'use client';

import type { AgentTraceEvent } from '@/lib/types/runner';
import { buildPrefixCacheReport } from '@/lib/xray/prefix-cache';

export function PrefixCacheInspector({ events }: { events: AgentTraceEvent[] }) {
  const report = buildPrefixCacheReport(events);

  if (report.turns.length === 0) {
    return (
      <p className="py-4 text-center text-xs text-slate-500">
        运行实验后，此处按轮次着色展示静态前缀 KV Cache 命中率与省费比例。
      </p>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
          <div className="text-[11px] text-slate-400">累计 Prompt Tokens</div>
          <div className="font-mono text-sm font-bold text-slate-100">
            {report.totalPromptTokens}
          </div>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
          <div className="text-[11px] text-slate-400">累计缓存命中</div>
          <div className="font-mono text-sm font-bold text-emerald-300">
            {report.totalCachedTokens} ({Math.round(report.overallHitRatio * 100)}%)
          </div>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-950/70 p-2">
          <div className="text-[11px] text-slate-400">预估输入成本降幅</div>
          <div className="font-mono text-sm font-bold text-sky-300">
            -{report.estimatedSavingsPct}%
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {report.turns.map((turn, turnIdx) => {
          const hitPct = Math.round(turn.hitRatio * 100);
          const uncachedPct = turn.totalTokens > 0 ? 100 - hitPct : 0;
          return (
            <div key={`${turn.turn}-${turnIdx}`} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="font-semibold text-slate-200">Turn {turn.turn}</span>
                <span className={hitPct >= 50 ? 'text-emerald-300' : 'text-amber-300'}>
                  命中 {turn.cachedTokens}/{turn.totalTokens} tokens（{hitPct}%）
                </span>
              </div>
              <div className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${hitPct}%` }}
                  title="KV Cache 命中前缀"
                />
                <div
                  className="h-full bg-amber-500/80 transition-all"
                  style={{ width: `${uncachedPct}%` }}
                  title="未命中 / 需重新 Prefill"
                />
              </div>

              {turn.segments.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {turn.segments.map((seg, idx) => {
                    const cls =
                      seg.totalTokens === 0
                        ? 'border-slate-700 bg-slate-800/50 text-slate-400'
                        : seg.cachedTokens >= seg.totalTokens
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                          : seg.cachedTokens > 0
                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-200';
                    return (
                      <span key={`${seg.role}-${idx}`} className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${cls}`}>
                        {seg.role}: {seg.cachedTokens}/{seg.totalTokens}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
