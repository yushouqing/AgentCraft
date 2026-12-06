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

export function buildWaterfallSpans(events: AgentTraceEvent[]): WaterfallSpan[] {
  if (events.length === 0) return [];

  const minTs = Math.min(...events.map((e) => e.timestampMs));
  const maxTs = Math.max(...events.map((e) => e.timestampMs));
  const rawSpans: Array<Omit<WaterfallSpan, 'offsetPct' | 'widthPct'>> = [];

  let openLlm: { id: string; turn: number; startMs: number; payload: Record<string, unknown> } | null = null;
  const openTools: Array<{ id: string; name: string; startMs: number; payload: Record<string, unknown> }> = [];

  for (const ev of events) {
    if (ev.kind === 'llm_request') {
      openLlm = {
        id: ev.eventId,
        turn: Number(ev.payload.turn ?? rawSpans.length + 1),
        startMs: ev.timestampMs,
        payload: ev.payload,
      };
    } else if (ev.kind === 'llm_response') {
      const start = openLlm?.startMs ?? ev.timestampMs;
      const reportedLatency = Number(ev.payload.latency_ms);
      const duration =
        Number.isFinite(reportedLatency) && reportedLatency >= 0
          ? reportedLatency
          : Math.max(1, ev.timestampMs - start);
      const pTok = Number(ev.payload.prompt_tokens ?? 0);
      const cTok = Number(ev.payload.completion_tokens ?? 0);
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
        startMs: ev.timestampMs,
        payload: ev.payload,
      });
    } else if (ev.kind === 'tool_end') {
      const toolName = String(ev.payload.name ?? 'tool');
      const idx = openTools.findIndex((t) => t.name === toolName);
      const opened = idx >= 0 ? openTools.splice(idx, 1)[0] : openTools.pop();
      const start = opened?.startMs ?? ev.timestampMs;
      const duration = Math.max(1, ev.timestampMs - start);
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
        startMs: ev.timestampMs,
        durationMs: 5,
        status: allowed ? 'ok' : 'blocked',
        meta: String(ev.payload.reason ?? ''),
        payload: ev.payload,
      });
    }
  }

  // Gracefully close any interrupted/unclosed spans from aborted or timed-out runs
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

  const totalSpan = Math.max(
    1,
    ...rawSpans.map((s) => s.startMs - minTs + s.durationMs)
  );

  return rawSpans.map((s) => ({
    ...s,
    offsetPct: Math.min(95, Math.max(0, Math.round(((s.startMs - minTs) / totalSpan) * 100))),
    widthPct: Math.min(100, Math.max(6, Math.round((s.durationMs / totalSpan) * 100))),
  }));
}
