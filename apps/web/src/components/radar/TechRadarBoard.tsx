'use client';

import { ArrowUpRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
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

const RINGS: Array<{
  key: 'all' | TechRadarItemView['ring'];
  label: string;
  badgeClass: string;
  color: string;
  radius: number;
}> = [
  { key: 'all', label: '全部环', badgeClass: 'bg-slate-800 text-slate-200', color: '#94a3b8', radius: 0 },
  { key: 'adopt', label: 'Adopt · 生产采用', badgeClass: 'bg-emerald-500/20 text-emerald-300', color: '#34d399', radius: 42 },
  { key: 'trial', label: 'Trial · 推荐试用', badgeClass: 'bg-sky-500/20 text-sky-300', color: '#38bdf8', radius: 74 },
  { key: 'assess', label: 'Assess · 前沿评估', badgeClass: 'bg-violet-500/20 text-violet-300', color: '#a78bfa', radius: 106 },
  { key: 'hold', label: 'Hold · 谨慎规避', badgeClass: 'bg-rose-500/20 text-rose-300', color: '#fb7185', radius: 134 },
];

const CATEGORIES: Array<{ key: 'all' | TechRadarItemView['category']; label: string; sectorAngle: number }> = [
  { key: 'all', label: '全部类别', sectorAngle: 0 },
  { key: 'protocol', label: '协议与连接', sectorAngle: 15 },
  { key: 'model', label: '模型能力', sectorAngle: 75 },
  { key: 'runtime', label: '运行时与沙盒', sectorAngle: 135 },
  { key: 'eval', label: '评测与进化', sectorAngle: 195 },
  { key: 'post-training', label: '后训练', sectorAngle: 255 },
  { key: 'multimodal', label: '多模态与具身', sectorAngle: 315 },
];

const STAGE_FIRST_CHAPTER: Record<number, string> = {
  0: '/learn/stage-00/ch-00-01',
  1: '/learn/stage-01/ch-01-01',
  2: '/learn/stage-02/ch-02-01',
  3: '/learn/stage-03/ch-03-01',
  4: '/learn/stage-04/ch-04-01',
  5: '/learn/stage-05/ch-05-01',
  6: '/learn/stage-06/ch-06-01',
};

export function TechRadarBoard({
  quarter,
  items,
}: {
  quarter: string;
  items: TechRadarItemView[];
}) {
  const [selectedRing, setSelectedRing] = useState<'all' | TechRadarItemView['ring']>('all');
  const [selectedCategory, setSelectedCategory] = useState<'all' | TechRadarItemView['category']>('all');
  const [query, setQuery] = useState('');
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedRing !== 'all' && item.ring !== selectedRing) return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.summary.toLowerCase().includes(q) &&
        !item.whenToUse.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, selectedRing, selectedCategory, query]);

  const plotted = useMemo(() => {
    const ringMap = new Map(RINGS.map((r) => [r.key, r]));
    const catMap = new Map(CATEGORIES.map((c) => [c.key, c]));
    const bucketCount = new Map<string, number>();

    return items.map((item, idx) => {
      const ring = ringMap.get(item.ring);
      const cat = catMap.get(item.category);
      const key = `${item.category}-${item.ring}`;
      const offset = bucketCount.get(key) ?? 0;
      bucketCount.set(key, offset + 1);

      const angleDeg = (cat?.sectorAngle ?? idx * 30) + offset * 18 - 8;
      const rad = (angleDeg * Math.PI) / 180;
      const r = (ring?.radius ?? 80) - 10 + (offset % 2) * 8;
      return {
        item,
        index: idx + 1,
        x: 160 + Math.cos(rad) * r,
        y: 160 + Math.sin(rad) * r,
        color: ring?.color ?? '#38bdf8',
      };
    });
  }, [items]);

  const visibleIds = new Set(visible.map((v) => v.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">2026+ AI Agent 前沿技术雷达</h1>
          <p className="mt-1 text-sm text-slate-400">
            当前评审周期：{quarter} · 将穿越周期的第一性原理与快变生态解耦，按环与技术域可视化定位选型边界。
          </p>
        </div>

        <label className="relative flex w-full max-w-xs items-center">
          <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索 MCP、A2A、RLVR、沙盒..."
            aria-label="搜索技术雷达条目"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </label>
      </div>

      <section className="grid grid-cols-1 gap-5 rounded-2xl border border-slate-800 bg-slate-900/50 p-5 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center lg:col-span-5">
          <svg
            viewBox="0 0 320 320"
            className="h-[280px] w-[280px] max-w-full"
            role="img"
            aria-label="AI Agent 四环技术雷达可视化图"
          >
            <circle cx="160" cy="160" r="144" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
            <circle cx="160" cy="160" r="114" fill="none" stroke="#334155" strokeDasharray="3 3" />
            <circle cx="160" cy="160" r="82" fill="none" stroke="#334155" strokeDasharray="3 3" />
            <circle cx="160" cy="160" r="50" fill="rgba(16, 185, 129, 0.08)" stroke="#059669" strokeWidth="1" />
            <line x1="16" y1="160" x2="304" y2="160" stroke="#1e293b" />
            <line x1="160" y1="16" x2="160" y2="304" stroke="#1e293b" />

            <text x="160" y="122" textAnchor="middle" fill="#34d399" fontSize="8" fontFamily="monospace">
              ADOPT
            </text>
            <text x="160" y="90" textAnchor="middle" fill="#38bdf8" fontSize="8" fontFamily="monospace">
              TRIAL
            </text>
            <text x="160" y="58" textAnchor="middle" fill="#a78bfa" fontSize="8" fontFamily="monospace">
              ASSESS
            </text>
            <text x="160" y="28" textAnchor="middle" fill="#fb7185" fontSize="8" fontFamily="monospace">
              HOLD
            </text>

            {plotted.map(({ item, index, x, y, color }) => {
              const isVisible = visibleIds.has(item.id);
              const isFocused = focusedId === item.id;
              return (
                <g
                  key={item.id}
                  onClick={() => setFocusedId(isFocused ? null : item.id)}
                  className="cursor-pointer"
                  opacity={isVisible ? 1 : 0.2}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isFocused ? 11 : 8}
                    fill={color}
                    fillOpacity={isFocused ? 0.95 : 0.85}
                    stroke="#020617"
                    strokeWidth="1.5"
                  />
                  <text
                    x={x}
                    y={y + 3}
                    textAnchor="middle"
                    fill="#020617"
                    fontSize="8"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {index}
                  </text>
                  <title>{`#${index} ${item.title} (${item.ring.toUpperCase()})`}</title>
                </g>
              );
            })}
          </svg>
          <p className="mt-1 text-[11px] text-slate-400">
            点击雷达编号点高亮对应技术卡片（当前展示 {visible.length}/{items.length} 项）
          </p>
        </div>

        <div className="flex flex-col justify-center gap-4 lg:col-span-7">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-300">按采纳成熟度环筛选</div>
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

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-300">按 6 大技术域筛选</div>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setSelectedCategory(c.key)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    selectedCategory === c.key
                      ? 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/50'
                      : 'border border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {focusedId && (
            <div className="rounded-lg border border-sky-500/40 bg-sky-950/20 px-3 py-2 text-xs text-sky-200">
              已聚焦雷达点：{items.find((i) => i.id === focusedId)?.title}
              <button
                type="button"
                onClick={() => setFocusedId(null)}
                className="ml-2 underline hover:text-white"
              >
                清除聚焦
              </button>
            </div>
          )}
        </div>
      </section>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-10 text-center text-xs text-slate-400">
          未找到符合当前筛选条件的技术雷达条目，请放宽环或关键词条件。
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((item) => {
            const ringMeta = RINGS.find((r) => r.key === item.ring);
            const catMeta = CATEGORIES.find((c) => c.key === item.category);
            const itemIndex = items.findIndex((i) => i.id === item.id) + 1;
            const stageHref = STAGE_FIRST_CHAPTER[item.relatedStage] ?? '/learn/stage-00/ch-00-01';
            const isFocused = focusedId === item.id;
            return (
              <article
                key={item.id}
                className={`rounded-xl border p-5 transition ${
                  isFocused
                    ? 'border-sky-400 bg-sky-950/20 ring-1 ring-sky-400/40'
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-100">
                    <span className="mr-1.5 font-mono text-xs text-sky-400">#{itemIndex}</span>
                    {item.title}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                      {catMeta?.label ?? item.category}
                    </span>
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${ringMeta?.badgeClass}`}>
                      {ringMeta?.label ?? item.ring.toUpperCase()}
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
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 font-mono text-[11px] text-slate-500">
                    <Link
                      href={stageHref}
                      className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 hover:underline"
                    >
                      前往关联阶段 Stage {item.relatedStage} 学习
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                    <span>最近评审：{item.lastReviewedAt}</span>
                  </div>
                </dl>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
