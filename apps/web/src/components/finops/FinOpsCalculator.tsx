'use client';

import { Calculator, Check, Copy, DollarSign, Gauge, Sparkles, TrendingDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useCopyFeedback } from '@/hooks/useCopyFeedback';
import {
  buildFinOpsMarkdownReport,
  calculateFinOps,
  MODEL_PRICING_PRESETS,
  USD_TO_CNY,
  type FinOpsInputs,
} from '@/lib/finops/calculator';

export function FinOpsCalculator() {
  const [inputs, setInputs] = useState<FinOpsInputs>({
    presetId: 'openai',
    dailySessions: 20_000,
    avgTurnsPerSession: 5,
    staticPrefixTokens: 8_000,
    dynamicPerTurnTokens: 1_200,
    avgOutputTokens: 350,
    cacheHitPct: 85,
    fastRoutePct: 65,
    compactionSavingsPct: 30,
  });

  const { copied, copy } = useCopyFeedback();

  const result = useMemo(() => calculateFinOps(inputs), [inputs]);
  const markdownReport = useMemo(() => buildFinOpsMarkdownReport(inputs, result), [inputs, result]);

  const update = <K extends keyof FinOpsInputs>(key: K, val: FinOpsInputs[K]) => {
    setInputs((prev) => ({ ...prev, [key]: val }));
  };

  const optRatioWidth =
    result.naiveMonthlyUsd > 0
      ? Math.max(4, Math.min(100, Math.round((result.optimizedMonthlyUsd / result.naiveMonthlyUsd) * 100)))
      : 100;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Controls */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-6">
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-100">
            <Calculator className="h-4 w-4 text-sky-400" />
            业务流量与工程优化参数调节
          </h2>
          <span className="font-mono text-[10px] text-slate-400">拖动滑块实时重算</span>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-300">模型家族组合（深思旗舰 + 轻量快模型）</div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {MODEL_PRICING_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => update('presetId', p.id)}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                  inputs.presetId === p.id
                    ? 'border-sky-400 bg-sky-500/20 font-semibold text-sky-100'
                    : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div>{p.flagshipName} + {p.fastName}</div>
                <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                  输入 ${p.flagshipInputPer1M}/1M · 缓存 ${p.flagshipCachedPer1M}/1M
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3 pt-1 text-xs">
          {[
            {
              key: 'dailySessions' as const,
              label: '日均活跃会话量（DAU 会话）',
              valueLabel: `${inputs.dailySessions.toLocaleString('en-US')} 次/天`,
              min: 1000,
              max: 200000,
              step: 1000,
              hint: '按每月 30 天折算总调用量',
            },
            {
              key: 'avgTurnsPerSession' as const,
              label: '每会话平均 ReAct 交互轮数',
              valueLabel: `${inputs.avgTurnsPerSession} 轮`,
              min: 1,
              max: 15,
              step: 1,
              hint: '含工具调用与观察回填轮次',
            },
            {
              key: 'staticPrefixTokens' as const,
              label: '静态系统提示词 + 工具 Schema 长度',
              valueLabel: `${inputs.staticPrefixTokens.toLocaleString('en-US')} Tokens`,
              min: 1000,
              max: 24000,
              step: 1000,
              hint: '前缀越长，冻结 KV Cache 的省钱杠杆越大',
            },
            {
              key: 'cacheHitPct' as const,
              label: 'KV Prefix Cache 命中率（Stage 1 铁律）',
              valueLabel: `${inputs.cacheHitPct}%`,
              min: 0,
              max: 92,
              step: 2,
              hint: '冻结静态前缀且不在首行塞时间戳可达 80%–90%',
            },
            {
              key: 'fastRoutePct' as const,
              label: '大小模型分层路由：轻量快模型分流占比（Stage 5）',
              valueLabel: `${inputs.fastRoutePct}%`,
              min: 0,
              max: 85,
              step: 5,
              hint: '简单查单/常规意图走快模型，复杂排查走深思旗舰',
            },
            {
              key: 'compactionSavingsPct' as const,
              label: '上下文压缩 + Artifact 旁路裁剪率（Stage 1 & 4）',
              valueLabel: `${inputs.compactionSavingsPct}%`,
              min: 0,
              max: 55,
              step: 5,
              hint: '剔除冗余历史工具日志、大报表走 SQL Artifact 旁路',
            },
          ].map((item) => (
            <label key={item.key} className="block space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-200">{item.label}</span>
                <span className="font-mono font-bold text-sky-300">{item.valueLabel}</span>
              </div>
              <input
                type="range"
                min={item.min}
                max={item.max}
                step={item.step}
                value={inputs[item.key]}
                onChange={(e) => update(item.key, Number(e.target.value))}
                className="w-full accent-sky-400"
              />
              <div className="text-[10px] text-slate-500">{item.hint}</div>
            </label>
          ))}
        </div>
      </section>

      {/* Right: Live Cost & Latency Breakdown */}
      <section className="space-y-4 lg:col-span-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-emerald-950/35 to-slate-900 p-4">
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
              <TrendingDown className="h-4 w-4" />
              工程优化综合降本幅度
            </div>
            <div className="mt-1 font-mono text-3xl font-extrabold text-emerald-300">
              -{result.savingsPct.toFixed(1)}%
            </div>
            <div className="mt-1 text-[11px] text-slate-300">
              年省约 <strong className="font-mono text-emerald-200">${Math.round(result.annualSavingsUsd).toLocaleString('en-US')}</strong>
              （约 ¥{Math.round(result.annualSavingsUsd * USD_TO_CNY).toLocaleString('en-US')}/年）
            </div>
          </div>

          <div className="rounded-2xl border border-sky-500/35 bg-gradient-to-br from-sky-950/35 to-slate-900 p-4">
            <div className="inline-flex items-center gap-1.5 text-xs text-sky-300">
              <Gauge className="h-4 w-4" />
              平均首字延迟（TTFT）变化
            </div>
            <div className="mt-1 font-mono text-3xl font-extrabold text-sky-200">
              {result.optimizedAvgTtftMs}ms
            </div>
            <div className="mt-1 text-[11px] text-slate-300">
              对比裸奔基线 <span className="line-through text-rose-300">{result.naiveAvgTtftMs}ms</span>，交互体感显著提速
            </div>
          </div>
        </div>

        {/* Visual Bar Comparison */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-100">
            <DollarSign className="h-4 w-4 text-amber-400" />
            月度推理账单直观对比（裸奔全旗舰 vs 工程优化组合）
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-rose-200">❌ 裸奔基线（全量 {result.preset.flagshipName}、0% 缓存）</span>
                <span className="font-mono font-bold text-rose-300">
                  ${Math.round(result.naiveMonthlyUsd).toLocaleString('en-US')}/月（¥{Math.round(result.naiveMonthlyCny).toLocaleString('en-US')}）
                </span>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-full rounded-full bg-gradient-to-r from-rose-600 to-rose-400" />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-emerald-200">✅ AgentCraft 工程优化方案</span>
                <span className="font-mono font-bold text-emerald-300">
                  ${Math.round(result.optimizedMonthlyUsd).toLocaleString('en-US')}/月（¥{Math.round(result.optimizedMonthlyCny).toLocaleString('en-US')}）
                </span>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all"
                  style={{ width: `${optRatioWidth}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 text-[11px] text-slate-300">
            <div>
              基线单会话成本：<span className="font-mono text-rose-300">${result.costPerSessionNaiveUsd.toFixed(4)}</span>
            </div>
            <div>
              优化后单会话成本：<span className="font-mono text-emerald-300">${result.costPerSessionOptimizedUsd.toFixed(4)}</span>
            </div>
          </div>
        </div>

        {/* One-click Markdown proposal export */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
              <Sparkles className="h-4 w-4" />
              可直接贴进立项 PPT / 评审文档的 Markdown 测算表
            </span>
            <button
              type="button"
              onClick={() => copy(markdownReport)}
              className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? '已复制测算表' : '复制立项测算表'}
            </button>
          </div>
          <pre className="max-h-48 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
            {markdownReport}
          </pre>
        </div>
      </section>
    </div>
  );
}
