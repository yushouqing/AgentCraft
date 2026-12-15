'use client';

import { useState } from 'react';
import { MaturityBadge, type MaturityLevel } from './MaturityBadge';

export interface ExtensionItemView {
  id: string;
  title: string;
  summary: string;
  maturity: MaturityLevel;
  readingMinutes: number;
  htmlBody?: string;
}

interface ExtensionHubProps {
  l1: ExtensionItemView[];
  l2: ExtensionItemView[];
  l3: ExtensionItemView[];
}

type TierKey = 'L1' | 'L2' | 'L3';

const TABS: Array<{ key: TierKey; label: string; hint: string }> = [
  { key: 'L1', label: 'L1 入门图解', hint: '小白必读 · 用生活比喻彻底讲透本章概念' },
  { key: 'L2', label: 'L2 工程对比', hint: '进阶实战 · 不同技术方案的选型权衡与 C# 映射' },
  { key: 'L3', label: 'L3 前沿论文', hint: '2026+ 最新协议、学术论文与专家级深水区' },
];

export function ExtensionHub({ l1, l2, l3 }: ExtensionHubProps) {
  const [activeTier, setActiveTier] = useState<TierKey>('L1');
  const map: Record<TierKey, ExtensionItemView[]> = { L1: l1, L2: l2, L3: l3 };
  const items = map[activeTier];

  return (
    <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-100">三阶知识延伸扩展舱</h3>
        <div role="tablist" aria-label="知识延伸难度层级" className="flex gap-1.5">
          {TABS.map((tab) => {
            const selected = activeTier === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTier(tab.key)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  selected
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/50'
                    : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <p className="mb-3 text-xs text-slate-400">
        {TABS.find((t) => t.key === activeTier)?.hint}
      </p>

      <div className="space-y-3">
        {items.map((item) => (
          <article key={item.id} className="rounded-md border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-100">{item.title}</h4>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">约 {item.readingMinutes} 分钟</span>
                <MaturityBadge maturity={item.maturity} />
              </div>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.summary}</p>
            {item.htmlBody && (
              <div
                className="prose prose-invert prose-xs mt-2 max-w-none border-t border-slate-800/80 pt-2 text-xs text-slate-300"
                dangerouslySetInnerHTML={{ __html: item.htmlBody }}
              />
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
