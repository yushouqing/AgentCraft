'use client';

import type { AgentTraceEvent } from '@/lib/types/runner';
import { buildStateDiffs } from '@/lib/xray/state-diff';

const CHANGE_BADGE: Record<'added' | 'changed' | 'removed' | 'unchanged', string> = {
  added: 'bg-emerald-500/15 text-emerald-300',
  changed: 'bg-amber-500/15 text-amber-300',
  removed: 'bg-rose-500/15 text-rose-300',
  unchanged: 'bg-slate-800 text-slate-400',
};

export function StateDiffViewer({ events }: { events: AgentTraceEvent[] }) {
  const diffs = buildStateDiffs(events);

  if (diffs.length === 0) {
    return (
      <p className="py-4 text-center text-xs text-slate-500">
        当实验发出 <code className="text-sky-300">state_snapshot</code> 事件（如状态栏更新、Skill 激活、上下文压缩前后）时，此处展示逐轮 Diff。
      </p>
    );
  }

  return (
    <div className="space-y-3 text-xs">
      {diffs.map((snap) => (
        <div key={snap.eventId} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="mb-2 font-mono text-[11px] font-semibold text-sky-300">{snap.label}</div>
          <div className="space-y-1 font-mono text-[11px]">
            {snap.entries.map((entry) => (
              <div key={entry.key} className="flex flex-wrap items-center gap-2 rounded bg-slate-900/70 px-2 py-1">
                <span className={`rounded px-1.5 py-0.5 text-[10px] uppercase ${CHANGE_BADGE[entry.change]}`}>
                  {entry.change}
                </span>
                <span className="font-semibold text-slate-200">{entry.key}:</span>
                {entry.change === 'changed' ? (
                  <span>
                    <span className="text-rose-300 line-through">{entry.before}</span>
                    <span className="mx-1 text-slate-500">→</span>
                    <span className="text-emerald-300">{entry.after}</span>
                  </span>
                ) : entry.change === 'removed' ? (
                  <span className="text-rose-300 line-through">{entry.before}</span>
                ) : (
                  <span className="text-slate-300">{entry.after}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
