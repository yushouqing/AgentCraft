'use client';

import { useState } from 'react';
import type { AgentTraceEvent } from '@/lib/types/runner';
import { buildWaterfallSpans } from '@/lib/xray/waterfall';

const BAR_COLOR: Record<'llm' | 'tool' | 'sidecar', string> = {
  llm: 'bg-sky-500',
  tool: 'bg-emerald-500',
  sidecar: 'bg-violet-500',
};

export function TraceWaterfall({ events }: { events: AgentTraceEvent[] }) {
  const spans = buildWaterfallSpans(events);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (spans.length === 0) {
    return (
      <p className="py-4 text-center text-xs text-slate-500">
        运行实验后，此处以 Span 瀑布树呈现每一步 LLM 思考、工具执行与安全审查耗时。
      </p>
    );
  }

  const selected = spans.find((s) => s.id === selectedId);

  return (
    <div className="space-y-2 text-xs">
      {spans.map((span) => (
        <button
          key={span.id}
          type="button"
          onClick={() => setSelectedId((prev) => (prev === span.id ? null : span.id))}
          className="block w-full rounded-md border border-slate-800 bg-slate-950/60 p-2 text-left hover:border-slate-700"
        >
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="font-semibold text-slate-200">{span.label}</span>
            <span
              className={
                span.status === 'interrupted' || span.status === 'blocked'
                  ? 'text-rose-300'
                  : 'text-slate-400'
              }
            >
              {span.meta}
            </span>
          </div>
          <div className="relative mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`absolute top-0 h-full rounded-full ${
                span.status === 'interrupted' || span.status === 'blocked'
                  ? 'bg-rose-500'
                  : BAR_COLOR[span.category]
              }`}
              style={{ left: `${span.offsetPct}%`, width: `${span.widthPct}%` }}
            />
          </div>
        </button>
      ))}

      {selected && (
        <pre className="max-h-40 overflow-auto rounded-md border border-slate-800 bg-slate-950 p-2.5 font-mono text-[11px] text-slate-300">
          {JSON.stringify(selected.payload, null, 2)}
        </pre>
      )}
    </div>
  );
}
