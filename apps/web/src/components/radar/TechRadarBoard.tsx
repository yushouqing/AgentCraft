'use client';

import { useState } from 'react';
import { MaturityBadge } from '../workbench/MaturityBadge';

export interface TechRadarItemView {
  id: string;
  title: string;
  category: 'protocol' | 'model' | 'runtime' | 'eval' | 'post-training' | 'multimodal';
  ring: 'adopt' | 'trial' | 'assess' | 'hold';
  maturity: 'production' | 'frontier';
  relatedStage: number;
  lastReviewedAt: string;
  summary: string;
  whenToUse: string;
  whenToAvoid: string;
}

const RINGS: Array<{ key: 'all' | TechRadarItemView['ring']; label: string; badgeClass: string }> = [
  { key: 'all', label: '全部环', badgeClass: 'bg-slate-800 text-slate-200' },
  { key: 'adopt', label: 'Adopt · 生产采用', badgeClass: 'bg-emerald-500/20 text-emerald-300' },
  { key: 'trial', label: 'Trial · 推荐试用', badgeClass: 'bg-sky-500/20 text-sky-300' },
  { key: 'assess', label: 'Assess · 前沿评估', badgeClass: 'bg-violet-500/20 text-violet-300' },
  { key: 'hold', label: 'Hold · 谨慎规避', badgeClass: 'bg-rose-500/20 text-rose-300' },
];

export function TechRadarBoard({
  quarter,
  items,
}: {
  quarter: string;
  items: TechRadarItemView[];
}) {
  const [selectedRing, setSelectedRing] = useState<'all' | TechRadarItemView['ring']>('all');
  const visible = selectedRing === 'all' ? items : items.filter((i) => i.ring === selectedRing);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">2026+ AI Agent 前沿技术雷达</h1>
          <p className="mt-1 text-sm text-slate-400">
            当前评审周期：{quarter} · 将穿越周期的第一性原理与快变生态解耦，按季度刷新，永不落伍。
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {RINGS.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setSelectedRing(r.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                selectedRing === r.key
                  ? 'bg-sky-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visible.map((item) => {
          const ringMeta = RINGS.find((r) => r.key === item.ring);
          return (
            <article key={item.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-100">{item.title}</h2>
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-semibold ${ringMeta?.badgeClass}`}>
                    {item.ring.toUpperCase()}
                  </span>
                  <MaturityBadge maturity={item.maturity} />
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-300">{item.summary}</p>
              <dl className="mt-3 space-y-1.5 border-t border-slate-800 pt-3 text-xs">
                <div>
                  <dt className="inline font-semibold text-emerald-300">适用边界：</dt>
                  <dd className="inline text-slate-300">{item.whenToUse}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-rose-300">避坑边界：</dt>
                  <dd className="inline text-slate-300">{item.whenToAvoid}</dd>
                </div>
                <div className="pt-1 font-mono text-[11px] text-slate-500">
                  关联阶段：Stage {item.relatedStage} · 最近评审：{item.lastReviewedAt}
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </div>
  );
}
