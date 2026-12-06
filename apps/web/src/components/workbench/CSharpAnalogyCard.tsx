'use client';

import { ChevronDown, ChevronRight, Code2 } from 'lucide-react';
import { useState } from 'react';

export interface CSharpAnalogyItem {
  agentConcept: string;
  csharpEquivalent: string;
  explanation: string;
}

export function CSharpAnalogyCard({ items }: { items: CSharpAnalogyItem[] }) {
  const [open, setOpen] = useState(true);

  if (items.length === 0) return null;

  return (
    <section className="rounded-lg border border-sky-500/30 bg-sky-950/20">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-sky-200 hover:bg-sky-900/20"
        aria-expanded={open}
      >
        <span className="inline-flex items-center gap-2">
          <Code2 className="h-4 w-4 text-sky-400" aria-hidden="true" />
          C# 工程师思维对照卡（{items.length} 项精确映射）
        </span>
        {open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </button>

      {open && (
        <div className="divide-y divide-slate-800/80 border-t border-sky-500/20 px-4 py-2">
          {items.map((item) => (
            <div key={item.agentConcept} className="py-3 text-sm">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                <span className="rounded bg-slate-800 px-2 py-0.5 text-amber-300">
                  {item.agentConcept}
                </span>
                <span className="text-slate-500">↔</span>
                <span className="rounded bg-sky-900/50 px-2 py-0.5 text-sky-200">
                  {item.csharpEquivalent}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-300">{item.explanation}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
