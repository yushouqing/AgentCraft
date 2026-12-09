'use client';

import { ChevronDown, ChevronRight, Code2, TrendingUp } from 'lucide-react';
import { useState } from 'react';

export function CaseMetricsAndDiff({
  impactMetrics = [],
  codeLanguage,
  antiPatternHtml,
  fixedHtml,
  defaultOpen = false,
}: {
  impactMetrics?: string[];
  codeLanguage?: string;
  antiPatternHtml?: string;
  fixedHtml?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const hasCode = Boolean(antiPatternHtml && fixedHtml);
  if (impactMetrics.length === 0 && !hasCode) return null;

  return (
    <div className="mt-3 space-y-2.5 border-t border-slate-800/80 pt-3">
      {impactMetrics.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
            <TrendingUp className="h-3 w-3" />
            量化收益：
          </span>
          {impactMetrics.map((metric) => (
            <span
              key={metric}
              className="rounded-full border border-emerald-500/30 bg-emerald-950/30 px-2 py-0.5 font-mono text-[10px] text-emerald-200"
            >
              {metric}
            </span>
          ))}
        </div>
      )}

      {hasCode && (
        <div>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-sky-300 transition hover:border-sky-500/50 hover:bg-slate-800"
          >
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
            <Code2 className="h-3.5 w-3.5" />
            {open ? '收起反模式 vs 生产修复代码对照' : '展开反模式 vs 生产修复代码对照'}
            {codeLanguage && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                {codeLanguage}
              </span>
            )}
          </button>

          {open && (
            <div className="mt-2.5 grid grid-cols-1 gap-2.5">
              <div className="overflow-hidden rounded-lg border border-rose-500/30 bg-slate-950">
                <div className="border-b border-rose-500/20 bg-rose-950/30 px-3 py-1 font-mono text-[10px] font-semibold text-rose-300">
                  ✗ 失败初版反模式（Before）
                </div>
                <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                  <code dangerouslySetInnerHTML={{ __html: antiPatternHtml! }} />
                </pre>
              </div>
              <div className="overflow-hidden rounded-lg border border-emerald-500/30 bg-slate-950">
                <div className="border-b border-emerald-500/20 bg-emerald-950/30 px-3 py-1 font-mono text-[10px] font-semibold text-emerald-300">
                  ✓ 生产改造写法（After）
                </div>
                <pre className="overflow-x-auto p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                  <code dangerouslySetInnerHTML={{ __html: fixedHtml! }} />
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
