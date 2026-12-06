import type { AgentTraceEvent } from '@/lib/types/runner';

export interface PrefixSegmentView {
  role: string;
  totalTokens: number;
  cachedTokens: number;
  uncachedTokens: number;
}

export interface PrefixTurnReport {
  turn: number;
  totalTokens: number;
  cachedTokens: number;
  uncachedTokens: number;
  hitRatio: number;
  segments: PrefixSegmentView[];
}

export interface PrefixCacheReport {
  turns: PrefixTurnReport[];
  totalPromptTokens: number;
  totalCachedTokens: number;
  overallHitRatio: number;
  /** Assumes cached prompt tokens cost 1/10th of uncached prefill tokens (Spec Ch1.2). */
  estimatedSavingsPct: number;
}

export function buildPrefixCacheReport(events: AgentTraceEvent[]): PrefixCacheReport {
  const turns: PrefixTurnReport[] = [];

  for (const ev of events) {
    if (ev.kind !== 'llm_request') continue;
    const cache = ev.payload.cache as Record<string, unknown> | undefined;
    if (!cache || typeof cache !== 'object') continue;

    const totalTokens = Number(cache.totalTokens ?? 0);
    const cachedTokens = Number(cache.cachedTokens ?? 0);
    const uncachedTokens = Number(cache.uncachedTokens ?? Math.max(0, totalTokens - cachedTokens));
    const hitRatio = totalTokens > 0 ? Math.min(1, Math.max(0, cachedTokens / totalTokens)) : 0;

    const rawSegs = Array.isArray(cache.segmentBreakdown)
      ? (cache.segmentBreakdown as Array<Record<string, unknown>>)
      : [];

    const segments: PrefixSegmentView[] = rawSegs.map((s) => ({
      role: String(s.role ?? 'unknown'),
      totalTokens: Number(s.totalTokens ?? 0),
      cachedTokens: Number(s.cachedTokens ?? 0),
      uncachedTokens: Number(s.uncachedTokens ?? 0),
    }));

    turns.push({
      turn: Number(ev.payload.turn ?? turns.length + 1),
      totalTokens,
      cachedTokens,
      uncachedTokens,
      hitRatio,
      segments,
    });
  }

  const totalPromptTokens = turns.reduce((acc, t) => acc + t.totalTokens, 0);
  const totalCachedTokens = turns.reduce((acc, t) => acc + t.cachedTokens, 0);
  const overallHitRatio = totalPromptTokens > 0 ? totalCachedTokens / totalPromptTokens : 0;
  // Savings formula: each cached token saves 90% of prefill cost
  const estimatedSavingsPct = totalPromptTokens > 0 ? Math.round(overallHitRatio * 90) : 0;

  return {
    turns,
    totalPromptTokens,
    totalCachedTokens,
    overallHitRatio,
    estimatedSavingsPct,
  };
}
