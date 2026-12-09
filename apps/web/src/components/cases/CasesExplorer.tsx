'use client';

import { ArrowRight, Filter, Search, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CaseMetricsAndDiff } from '@/components/cases/CaseMetricsAndDiff';
import { MaturityBadge } from '@/components/workbench/MaturityBadge';

export interface CaseExplorerItem {
  id: string;
  stage: number;
  difficulty: '1' | '2' | '3';
  isShopPilot: boolean;
  shopPilotVersion?: string;
  title: string;
  maturity: 'production' | 'frontier' | 'mixed';
  context: string;
  failurePattern: string;
  rootCause: string;
  productionFix: string;
  codeLanguage?: string;
  antiPatternHtml?: string;
  fixedHtml?: string;
  impactMetrics?: string[];
  chapterHref: string;
  chapterLabel: string;
}

export function CasesExplorer({ items }: { items: CaseExplorerItem[] }) {
  const [stageFilter, setStageFilter] = useState<number | 'all'>('all');
  const [onlyShopPilot, setOnlyShopPilot] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((c) => {
      if (stageFilter !== 'all' && c.stage !== stageFilter) return false;
      if (onlyShopPilot && !c.isShopPilot) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.context.toLowerCase().includes(q) ||
        c.rootCause.toLowerCase().includes(q) ||
        c.productionFix.toLowerCase().includes(q) ||
        (c.shopPilotVersion ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, stageFilter, onlyShopPilot, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <Filter className="mr-1 h-3.5 w-3.5 text-sky-400" />
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`rounded-md px-2.5 py-1 font-medium ${
              stageFilter === 'all' ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            全部 ({items.length})
          </button>
          {[0, 1, 2, 3, 4, 5, 6].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`rounded-md px-2.5 py-1 font-mono font-medium ${
                stageFilter === st ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              S{st}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyShopPilot((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
              onlyShopPilot
                ? 'bg-amber-500 text-slate-950'
                : 'border border-amber-500/40 bg-amber-950/20 text-amber-200 hover:bg-amber-950/40'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            只看 ShopPilot v0.1 → v1.0 演进主线
          </button>

          <div className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索案例关键词..."
              className="w-40 bg-transparent text-xs text-slate-100 placeholder-slate-500 outline-none"
            />
          </div>
        </div>
      </div>

      <div className="text-xs text-slate-400">
        当前共展示 <strong className="text-slate-100">{filtered.length}</strong> 例生产演进与故障复盘案例
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((cs) => (
          <article
            key={cs.id}
            id={cs.id}
            className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                    Stage {cs.stage}
                  </span>
                  <span className="font-mono text-amber-400">{'★'.repeat(Number(cs.difficulty))}</span>
                  {cs.shopPilotVersion && (
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                      ShopPilot {cs.shopPilotVersion}
                    </span>
                  )}
                </div>
                <MaturityBadge maturity={cs.maturity} />
              </div>

              <h2 className="mt-2.5 text-sm font-semibold text-slate-100">{cs.title}</h2>
              <div className="mt-3 space-y-2 leading-relaxed text-slate-300">
                <p>
                  <strong className="text-slate-100">业务背景：</strong>
                  {cs.context}
                </p>
                <p>
                  <strong className="text-rose-300">失败初版：</strong>
                  {cs.failurePattern}
                </p>
                <p>
                  <strong className="text-amber-300">根因剖析：</strong>
                  {cs.rootCause}
                </p>
                <p>
                  <strong className="text-emerald-300">生产改造：</strong>
                  {cs.productionFix}
                </p>
              </div>

              <CaseMetricsAndDiff
                impactMetrics={cs.impactMetrics}
                codeLanguage={cs.codeLanguage}
                antiPatternHtml={cs.antiPatternHtml}
                fixedHtml={cs.fixedHtml}
              />
            </div>

            <div className="mt-4 border-t border-slate-800 pt-3">
              <Link
                href={cs.chapterHref}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200"
              >
                前往对应课程：{cs.chapterLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
