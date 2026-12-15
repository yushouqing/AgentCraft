'use client';

import { BarChart3, CheckCircle2, FlaskConical, Scale, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { recordT1LabCompletion } from '@/lib/progress/record-t1-completion';
import {
  BUDGET_CAPABILITY_SERIES,
  computeMultipleComparisonsFwer,
  computePairedMcNemar,
  computePassMetrics,
} from '@/lib/xray/eval-stats';

type SandboxTab = 'passk' | 'mcnemar' | 'budget';

export function EvalStatsSandbox({
  chapterId,
  labId,
}: {
  chapterId?: string;
  labId?: string;
} = {}) {
  const [tab, setTab] = useState<SandboxTab>('passk');
  const [visitedTabs, setVisitedTabs] = useState<Record<SandboxTab, boolean>>({
    passk: true,
    mcnemar: false,
    budget: false,
  });
  const [adjustedSlider, setAdjustedSlider] = useState(false);
  const [completed, setCompleted] = useState(false);
  const recordedRef = useRef(false);

  const tabsVisitedCount = Object.values(visitedTabs).filter(Boolean).length;

  useEffect(() => {
    if (tabsVisitedCount >= 2 && adjustedSlider && !recordedRef.current) {
      recordedRef.current = true;
      setCompleted(true);
      if (chapterId && labId) {
        void recordT1LabCompletion(chapterId, labId, 2);
      }
    }
  }, [tabsVisitedCount, adjustedSlider, chapterId, labId]);

  // Pass@k vs Pass^k state
  const [singleRatePct, setSingleRatePct] = useState(80);
  const [kTrials, setKTrials] = useState(5);

  // Paired McNemar + Multiple comparisons state
  const [bOnlyNew, setBOnlyNew] = useState(8);
  const [cOnlyOld, setCOnlyOld] = useState(4);
  const [comparisons, setComparisons] = useState(6);

  const passRes = useMemo(
    () => computePassMetrics(singleRatePct / 100, kTrials),
    [singleRatePct, kTrials]
  );
  const mcnemarRes = useMemo(
    () => computePairedMcNemar(bOnlyNew, cOnlyOld),
    [bOnlyNew, cOnlyOld]
  );
  const fwerRes = useMemo(
    () => computeMultipleComparisonsFwer(comparisons, 0.05),
    [comparisons]
  );

  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-sky-200">
            <FlaskConical className="h-4 w-4 text-sky-400" />
            评估统计学交互实验台（零 Key 实时模拟）
          </span>
          <p className="mt-0.5 text-[11px] text-slate-400">
            大白话目标：用直观滑块搞懂“连跑 5 次全稳（Pass^k）”与“别把随机运气当真提升（McNemar & 假阳性）”。
          </p>
        </div>
        <div role="tablist" aria-label="评估统计学工具切换" className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'passk', label: 'Pass@k vs Pass^k', icon: BarChart3 },
              { id: 'mcnemar', label: 'McNemar & 假阳性', icon: Scale },
              { id: 'budget', label: '预算—能力曲线', icon: TrendingUp },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                setTab(id);
                setVisitedTabs((prev) => ({ ...prev, [id]: true }));
              }}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                tab === id
                  ? 'bg-sky-500 text-slate-950'
                  : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'passk' && (
        <div className="space-y-4">
          <p className="leading-relaxed text-slate-300">
            <strong className="text-sky-300">Pass@k</strong> 衡量“连续跑 k 次只要做对 1 次”（测模型能力天花板），而{' '}
            <strong className="text-amber-300">Pass^k</strong> 衡量“连续跑 k 次必须次次全对”（测生产上线稳定性）。拉动下方滑块，直观感受为什么 80% 单次成功率在生产环境连跑 5 次后会暴跌至 32.8%！
          </p>

          <div className="grid grid-cols-1 gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3 sm:grid-cols-2">
            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-300">
                <span>单次试验成功率 (p)</span>
                <span className="font-mono text-sky-300">{singleRatePct}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={99}
                value={singleRatePct}
                onChange={(e) => {
                  setSingleRatePct(Number(e.target.value));
                  setAdjustedSlider(true);
                }}
                className="w-full accent-sky-400"
              />
            </label>

            <label className="space-y-1.5">
              <div className="flex justify-between text-slate-300">
                <span>连续试验次数 (k)</span>
                <span className="font-mono text-amber-300">k = {kTrials}</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                value={kTrials}
                onChange={(e) => {
                  setKTrials(Number(e.target.value));
                  setAdjustedSlider(true);
                }}
                className="w-full accent-amber-400"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-sky-500/30 bg-sky-950/20 p-3.5">
              <div className="font-mono text-[11px] text-sky-300">Pass@k = 1 - (1 - p)^k</div>
              <div className="mt-1 text-2xl font-bold text-sky-200">
                {(passRes.passAtK * 100).toFixed(1)}%
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-400"
                  style={{ width: `${(passRes.passAtK * 100).toFixed(1)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">适合离线探索/代码生成最佳候选筛选</p>
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 p-3.5">
              <div className="font-mono text-[11px] text-amber-300">Pass^k = p^k</div>
              <div className="mt-1 text-2xl font-bold text-amber-200">
                {(passRes.passPowK * 100).toFixed(1)}%
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ width: `${(passRes.passPowK * 100).toFixed(1)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">面向金融/客服等要求每次都稳的生产 SLA</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'mcnemar' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="font-semibold text-slate-100">配对 McNemar 检验（精确双侧二项检验）</div>
            <p className="mt-1 text-[11px] text-slate-400">
              在完全相同的评测题集上跑新旧两版 Agent，只看“一胜一负”的分歧对（b：仅新版过，c：仅旧版过）。
            </p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-slate-300">b（旧败新胜题数）：{bOnlyNew}</span>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={bOnlyNew}
                  onChange={(e) => {
                    setBOnlyNew(Number(e.target.value));
                    setAdjustedSlider(true);
                  }}
                  className="w-full accent-emerald-400"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">c（旧胜新败题数）：{cOnlyOld}</span>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={cOnlyOld}
                  onChange={(e) => {
                    setCOnlyOld(Number(e.target.value));
                    setAdjustedSlider(true);
                  }}
                  className="w-full accent-rose-400"
                />
              </label>
            </div>

            <div
              aria-live="polite"
              className={`mt-3 rounded-lg border p-3 ${
                mcnemarRes.significantAt05 && mcnemarRes.bOnlyNewPassed > mcnemarRes.cOnlyOldPassed
                  ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
                  : mcnemarRes.significantAt05 && mcnemarRes.bOnlyNewPassed < mcnemarRes.cOnlyOldPassed
                    ? 'border-rose-500/40 bg-rose-950/20 text-rose-200'
                    : 'border-amber-500/40 bg-amber-950/20 text-amber-200'
              }`}
            >
              <div className="font-mono text-xs">
                分歧总数 n = {mcnemarRes.discordantTotal} · 精确 p = {mcnemarRes.pValue.toFixed(4)} · χ²(cc) ={' '}
                {mcnemarRes.chiSquareCorrected.toFixed(2)}
              </div>
              <div className="mt-1 text-[11px]">{mcnemarRes.verdict}</div>
            </div>
          </div>

          <div className="rounded-lg border border-rose-500/30 bg-rose-950/15 p-3.5">
            <div className="flex items-center justify-between font-semibold text-rose-200">
              <span>多重比较假阳性陷阱（FWER = 1 - (1 - 0.05)^m）</span>
              <span className="font-mono text-sm text-rose-300">
                {(fwerRes.familyWiseErrorRate * 100).toFixed(1)}%
              </span>
            </div>
            <label className="mt-2 block space-y-1">
              <span className="text-[11px] text-slate-300">
                同时对比候选 Prompt / 变体组数 m = {comparisons}（如 6 组平行实验）
              </span>
              <input
                type="range"
                min={1}
                max={20}
                value={comparisons}
                onChange={(e) => {
                  setComparisons(Number(e.target.value));
                  setAdjustedSlider(true);
                }}
                className="w-full accent-rose-400"
              />
            </label>
            <p className="mt-2 text-[11px] text-slate-300">
              即使所有改动完全无效，连做 {comparisons} 次 α=0.05 检验，至少撞出 1 个“假显著”的概率高达{' '}
              <strong className="text-rose-300">{(fwerRes.familyWiseErrorRate * 100).toFixed(1)}%</strong>！使用
              Bonferroni 校正后单次阈值应收紧至{' '}
              <code className="text-sky-300">α&apos; = {fwerRes.bonferroniAlpha.toFixed(4)}</code>。
            </p>
          </div>
        </div>
      )}

      {tab === 'budget' && (
        <div className="space-y-3">
          <div className="font-semibold text-slate-100">预算—能力曲线反转（短预算领先不能外推长程任务）</div>
          <p className="text-[11px] leading-relaxed text-slate-300">
            在 2 步极短预算下，轻量快模型往往领先（72% vs 54%）；一旦任务扩展到 10–20 步复杂排查，深度思考模型显著反超（95% vs 81%）。评测必须在真实生产步数与成本预算区间内绘制完整曲线。
          </p>
          <div className="flex items-center gap-4 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
              轻量快模型
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-violet-400" />
              深度思考模型
            </span>
          </div>
          <div className="space-y-2.5 rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            {BUDGET_CAPABILITY_SERIES.map((pt) => (
              <div key={pt.stepBudget} className="space-y-1">
                <div className="flex items-center justify-between font-mono text-[11px] text-slate-300">
                  <span>{pt.label}</span>
                  <span>
                    快模型 {(pt.fastModelPassRate * 100).toFixed(0)}% ｜ 思考模型{' '}
                    {(pt.reasoningModelPassRate * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${pt.fastModelPassRate * 100}%` }}
                    />
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded bg-slate-800">
                    <div
                      className="h-full bg-violet-400"
                      style={{ width: `${pt.reasoningModelPassRate * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        className={`rounded-lg border px-3 py-2 text-[11px] ${
          completed
            ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
            : 'border-slate-800 bg-slate-950/60 text-slate-400'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className={`h-3.5 w-3.5 ${completed ? 'text-emerald-400' : 'text-slate-600'}`} />
            {completed
              ? 'Lab 5.1 统计学实验台已通关（已同步能力雷达）'
              : '切换至少 2 个统计标签页并拖动任意参数滑块即可点亮 Lab 5.1 通关'}
          </span>
          <span className="font-mono">{(tabsVisitedCount >= 2 ? 1 : 0) + (adjustedSlider ? 1 : 0)}/2</span>
        </div>
      </div>
    </div>
  );
}
