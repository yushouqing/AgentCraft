'use client';

import { AlertTriangle, ArrowRight, BookOpenCheck, Code2, Filter, Lightbulb, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';

export interface GlossaryItemView {
  id: string;
  term: string;
  aliases: string[];
  stage: number;
  chapterHref: string;
  chapterLabel: string;
  plainExplain: string;
  csharpAnalogy: string;
  pitfall: string;
}

const STAGE_BADGE: Record<number, string> = {
  0: 'Stage 0 · 小白破冰',
  1: 'Stage 1 · 上下文与缓存',
  2: 'Stage 2 · 记忆与 RAG',
  3: 'Stage 3 · 工具与 MCP',
  4: 'Stage 4 · Coding 与安全',
  5: 'Stage 5 · 评估与进化',
  6: 'Stage 6 · 多 Agent 与前沿',
};

export function GlossaryExplorer({ items }: { items: GlossaryItemView[] }) {
  const [stageFilter, setStageFilter] = useState<number | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (stageFilter !== 'all' && it.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        it.term.toLowerCase().includes(q) ||
        it.plainExplain.toLowerCase().includes(q) ||
        it.csharpAnalogy.toLowerCase().includes(q) ||
        it.aliases.some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [items, stageFilter, query]);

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
            全部词条 ({items.length})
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

        <div className="flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1.5">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜术语或白话：如 KV Cache / 幻觉 / MCP..."
            className="w-56 bg-transparent text-xs text-slate-100 placeholder-slate-500 outline-none sm:w-64"
          />
        </div>
      </div>

      <div className="text-xs text-slate-400">
        当前共展示 <strong className="text-slate-100">{filtered.length}</strong> 条专业术语的大白话图解与 C# 映射
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((item) => (
          <article
            key={item.id}
            id={item.id}
            className="flex scroll-mt-20 flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                  {STAGE_BADGE[item.stage] ?? `Stage ${item.stage}`}
                </span>
                <div className="flex flex-wrap gap-1">
                  {item.aliases.slice(0, 3).map((al) => (
                    <span
                      key={al}
                      className="rounded border border-slate-800 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-400"
                    >
                      {al}
                    </span>
                  ))}
                </div>
              </div>

              <h2 className="mt-2.5 text-base font-bold text-slate-50">{item.term}</h2>

              <div className="mt-3 space-y-2.5 leading-relaxed">
                <div className="rounded-lg border border-sky-500/25 bg-sky-950/20 p-3 text-slate-100">
                  <div className="mb-1 inline-flex items-center gap-1 font-semibold text-sky-300">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
                    大白话秒懂：
                  </div>
                  <p>
                    <InlineCodeText text={item.plainExplain} />
                  </p>
                </div>

                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-slate-200">
                  <div className="mb-0.5 inline-flex items-center gap-1 font-semibold text-violet-300">
                    <Code2 className="h-3.5 w-3.5" />
                    C# / .NET 工程师类比：
                  </div>
                  <p>
                    <InlineCodeText text={item.csharpAnalogy} />
                  </p>
                </div>

                <div className="rounded-lg border border-amber-500/20 bg-amber-950/15 p-2.5 text-amber-100">
                  <div className="mb-0.5 inline-flex items-center gap-1 font-semibold text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    小白与生产避坑：
                  </div>
                  <p>
                    <InlineCodeText text={item.pitfall} />
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-800 pt-3">
              <Link
                href={item.chapterHref}
                className="inline-flex items-center gap-1 font-medium text-sky-300 hover:text-sky-200"
              >
                <BookOpenCheck className="h-3.5 w-3.5" />
                去精讲章节实战：{item.chapterLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
