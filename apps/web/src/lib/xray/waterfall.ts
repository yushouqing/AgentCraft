import type { AgentTraceEvent } from '@/lib/types/runner';

export interface WaterfallSpan {
  id: string;
  label: string;
  category: 'llm' | 'tool' | 'sidecar';
  startMs: number;
  durationMs: number;
  offsetPct: number;
  widthPct: number;
  status: 'ok' | 'blocked' | 'interrupted';
  meta: string;
  payload: Record<string, unknown>;
}

function toFinite(val: unknown, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function buildWaterfallSpans(events: AgentTraceEvent[]): WaterfallSpan[] {
  if (events.length === 0) return [];

  const validTimestamps = events.map((e) => toFinite(e.timestampMs, 0));
  const minTs = Math.min(...validTimestamps);
  const maxTs = Math.max(...validTimestamps);
  const rawSpans: Array<Omit<WaterfallSpan, 'offsetPct' | 'widthPct'>> = [];

  let openLlm: { id: string; turn: number; startMs: number; payload: Record<string, unknown> } | null = null;
  const openTools: Array<{ id: string; name: string; startMs: number; payload: Record<string, unknown> }> = [];

  for (const ev of events) {
    const ts = toFinite(ev.timestampMs, minTs);
    if (ev.kind === 'llm_request') {
      if (openLlm) {
        rawSpans.push({
          id: openLlm.id,
          label: `LLM Turn ${openLlm.turn} (中断)`,
          category: 'llm',
          startMs: openLlm.startMs,
          durationMs: Math.max(1, ts - openLlm.startMs),
          status: 'interrupted',
          meta: 'interrupted',
          payload: openLlm.payload,
        });
      }
      openLlm = {
        id: ev.eventId,
        turn: toFinite(ev.payload.turn, rawSpans.length + 1),
        startMs: ts,
        payload: ev.payload,
      };
    } else if (ev.kind === 'llm_response') {
      const start = openLlm?.startMs ?? ts;
      const reportedLatency = Number(ev.payload.latency_ms);
      const duration =
        Number.isFinite(reportedLatency) && reportedLatency >= 0
          ? reportedLatency
          : Math.max(1, ts - start);
      const pTok = toFinite(ev.payload.prompt_tokens, 0);
      const cTok = toFinite(ev.payload.completion_tokens, 0);
      rawSpans.push({
        id: openLlm?.id ?? ev.eventId,
        label: `LLM Turn ${ev.payload.turn ?? openLlm?.turn ?? 1}`,
        category: 'llm',
        startMs: start,
        durationMs: duration,
        status: 'ok',
        meta: `${pTok} in / ${cTok} out · ${duration}ms`,
        payload: ev.payload,
      });
      openLlm = null;
    } else if (ev.kind === 'tool_start') {
      openTools.push({
        id: ev.eventId,
        name: String(ev.payload.name ?? 'tool'),
        startMs: ts,
        payload: ev.payload,
      });
    } else if (ev.kind === 'tool_end') {
      const toolName = String(ev.payload.name ?? 'tool');
      const idx = openTools.findIndex((t) => t.name === toolName);
      const opened = idx >= 0 ? openTools.splice(idx, 1)[0] : undefined;
      const start = opened?.startMs ?? ts;
      const duration = Math.max(1, ts - start);
      rawSpans.push({
        id: opened?.id ?? ev.eventId,
        label: `Tool: ${toolName}`,
        category: 'tool',
        startMs: start,
        durationMs: duration,
        status: 'ok',
        meta: `${duration}ms`,
        payload: ev.payload,
      });
    } else if (ev.kind === 'sidecar_verdict') {
      const allowed = Boolean(ev.payload.allow ?? true);
      rawSpans.push({
        id: ev.eventId,
        label: `Sidecar: ${allowed ? 'ALLOW' : 'BLOCK'}`,
        category: 'sidecar',
        startMs: ts,
        durationMs: 5,
        status: allowed ? 'ok' : 'blocked',
        meta: String(ev.payload.reason ?? ''),
        payload: ev.payload,
      });
    }
  }

  if (openLlm) {
    rawSpans.push({
      id: openLlm.id,
      label: `LLM Turn ${openLlm.turn} (中断)`,
      category: 'llm',
      startMs: openLlm.startMs,
      durationMs: Math.max(1, maxTs - openLlm.startMs),
      status: 'interrupted',
      meta: 'interrupted',
      payload: openLlm.payload,
    });
  }
  for (const t of openTools) {
    rawSpans.push({
      id: t.id,
      label: `Tool: ${t.name} (未结束)`,
      category: 'tool',
      startMs: t.startMs,
      durationMs: Math.max(1, maxTs - t.startMs),
      status: 'interrupted',
      meta: 'interrupted',
      payload: t.payload,
    });
  }

  const totalSpan = Math.max(1, ...rawSpans.map((s) => Math.max(0, s.startMs - minTs) + s.durationMs));

  return rawSpans.map((s) => ({
    ...s,
    offsetPct: Math.min(95, Math.max(0, Math.round((Math.max(0, s.startMs - minTs) / totalSpan) * 100))),
    widthPct: Math.min(100, Math.max(6, Math.round((s.durationMs / totalSpan) * 100))),
  }));
}
