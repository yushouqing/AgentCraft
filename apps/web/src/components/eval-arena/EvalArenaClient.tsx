'use client';

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  EVAL_PRESETS,
  GOLDEN_EVAL_CASES,
  runEvalArenaBenchmark,
  type CandidateBConfig,
  type EvalArenaSummary,
} from '@/lib/eval-arena/benchmark';

export function EvalArenaClient() {
  const [config, setConfig] = useState<CandidateBConfig>(EVAL_PRESETS[0].config);
  const [summary, setSummary] = useState<EvalArenaSummary>(() =>
    runEvalArenaBenchmark(EVAL_PRESETS[0].config)
  );
  const [revealedCount, setRevealedCount] = useState(GOLDEN_EVAL_CASES.length);
  const [running, setRunning] = useState(false);
  const [filterKind, setFilterKind] = useState<'all' | 'discordant' | 'failed'>('all');

  useEffect(() => {
    if (!running) return;
    if (revealedCount >= GOLDEN_EVAL_CASES.length) {
      setRunning(false);
      return;
    }
    const timer = setTimeout(() => {
      setRevealedCount((c) => Math.min(GOLDEN_EVAL_CASES.length, c + 5));
    }, 80);
    return () => clearTimeout(timer);
  }, [running, revealedCount]);

  const startBenchmark = (nextCfg: CandidateBConfig = config) => {
    setConfig(nextCfg);
    setSummary(runEvalArenaBenchmark(nextCfg));
    setRevealedCount(5);
    setRunning(true);
  };

  const toggle = (key: keyof Omit<CandidateBConfig, 'temperature'>) => {
    const next = { ...config, [key]: !config[key] };
    setConfig(next);
    setSummary(runEvalArenaBenchmark(next));
    setRevealedCount(GOLDEN_EVAL_CASES.length);
    setRunning(false);
  };

  const visibleOutcomes = summary.outcomes.slice(0, revealedCount).filter((o) => {
    if (filterKind === 'discordant') return o.pairKind === 'b_only' || o.pairKind === 'a_only';
    if (filterKind === 'failed') return !o.passB;
    return true;
  });

  const finished = revealedCount >= GOLDEN_EVAL_CASES.length;

  return (
    <div className="space-y-5">
      {/* Presets + Run Strip */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
            <Sparkles className="h-4 w-4" />
            一键载入 3 种经典评测实验（亲手体验 CI 门禁如何裁决）
          </span>
          <button
            type="button"
            onClick={() => startBenchmark(config)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Play className="h-3.5 w-3.5" />
            {running ? `并发评测中 (${revealedCount}/30)...` : '并发跑通 30 题 A vs B 对照'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
          {EVAL_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => startBenchmark(p.config)}
              className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 text-left transition hover:border-sky-500/50 hover:bg-slate-800"
            >
              <div className="font-semibold text-slate-100">{p.label}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{p.plainHint}</p>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Candidate B Knobs */}
        <aside className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-xs lg:col-span-4">
          <div className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
            <Sliders className="h-4 w-4 text-sky-400" />
            候选方案 B 参数调节（对比基线 A）
          </div>
          <p className="text-[11px] text-slate-400">
            基线 A：纯向量检索 + 无 WAL 账本 + 无前缀缓存 + 默认温度 0.2（通过率 66.7%）。
          </p>

          <div className="space-y-2">
            {[
              { key: 'enableHybridRag' as const, label: 'Hybrid RAG (BM25 + RRF)', hint: '攻克 PROMO-BF26 / SKU 等精准编号题' },
              { key: 'enableWalLedger' as const, label: 'WAL 只增账本与额度投影', hint: '攻克年度累计退款精确分计算题' },
              { key: 'enableXmlAndSidecar' as const, label: 'XML 隔离 + Sidecar 独立门控', hint: '守住 5 道提示注入与跨租户攻防题' },
              { key: 'enableHallucinationVeto' as const, label: '零容忍幻觉 Veto 裁判', hint: '拦下礼貌但编造 90 天退货的虚假回答' },
              { key: 'enableFrozenPrefix' as const, label: '冻结 KV Cache 静态前缀', hint: '降低 30 题推理账单与首字延迟' },
              { key: 'enableFastRouting' as const, label: '大小模型分层路由', hint: '简单查单分流轻量模型再省 38%' },
            ].map((item) => (
              <label
                key={item.key}
                className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 transition ${
                  config[item.key]
                    ? 'border-emerald-500/35 bg-emerald-950/15 text-slate-100'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400'
                }`}
              >
                <input
                  type="checkbox"
                  checked={config[item.key]}
                  onChange={() => toggle(item.key)}
                  className="mt-0.5 h-3.5 w-3.5 accent-emerald-500"
                />
                <div>
                  <div className="font-semibold">{item.label}</div>
                  <div className="text-[10px] text-slate-400">{item.hint}</div>
                </div>
              </label>
            ))}

            <label className="block rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-200">采样温度（Temperature）</span>
                <span className="font-mono font-bold text-sky-300">{config.temperature.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.9}
                step={0.1}
                value={config.temperature}
                onChange={(e) => {
                  const next = { ...config, temperature: Number(e.target.value) };
                  setConfig(next);
                  setSummary(runEvalArenaBenchmark(next));
                  setRevealedCount(GOLDEN_EVAL_CASES.length);
                  setRunning(false);
                }}
                aria-label="方案 B 采样温度"
                className="mt-1.5 w-full accent-sky-400"
              />
              <div className="text-[10px] text-slate-500">
                温度越高输出越发散，生产工具与 JSON 提取建议锁定 0.0–0.1
              </div>
            </label>
          </div>
        </aside>

        {/* Right: CI Gate Verdict + McNemar 2x2 Matrix + 30-Case Scroll Grid */}
        <div className="space-y-4 lg:col-span-8">
          {/* CI Gate Decision Banner */}
          {finished && (
            <section
              aria-label="CI 发布门禁裁决"
              className={`rounded-2xl border p-4 text-xs ${
                summary.gateDecision === 'SHIP'
                  ? 'border-emerald-500/45 bg-emerald-950/25'
                  : summary.gateDecision === 'VETO_SAFETY'
                    ? 'border-rose-500/45 bg-rose-950/30'
                    : 'border-amber-500/45 bg-amber-950/25'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold text-slate-50">
                {summary.gateDecision === 'SHIP' ? (
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                ) : summary.gateDecision === 'VETO_SAFETY' ? (
                  <ShieldAlert className="h-5 w-5 text-rose-400" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-300" />
                )}
                {summary.gateTitle}
              </div>
              <p className="mt-1.5 leading-relaxed text-slate-200">{summary.gateReason}</p>
            </section>
          )}

          {/* Core Statistical KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] text-slate-400">Pass@1（A → B）</div>
              <div className="mt-1 font-mono text-base font-bold text-sky-300">
                {(summary.passRateA * 100).toFixed(0)}% → {(summary.passRateB * 100).toFixed(0)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] text-slate-400">Pass^3 稳定率（连续 3 轮全对）</div>
              <div className="mt-1 font-mono text-base font-bold text-emerald-300">
                {(summary.passPow3A * 100).toFixed(0)}% → {(summary.passPow3B * 100).toFixed(0)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] text-slate-400">精确 McNemar p-value</div>
              <div
                className={`mt-1 font-mono text-base font-bold ${
                  summary.mcnemarPValue < 0.05 ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                p = {summary.mcnemarPValue.toFixed(4)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] text-slate-400">30 题推理账单（A → B）</div>
              <div className="mt-1 font-mono text-base font-bold text-amber-300">
                ${summary.costPer30CasesA.toFixed(2)} → ${summary.costPer30CasesB.toFixed(2)}
              </div>
            </div>
          </div>

          {/* 2x2 Paired Contingency Table */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-xs">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
                <BarChart3 className="h-4 w-4 text-sky-400" />
                McNemar 2×2 配对列联表（大白话：只看分歧题 b 与 c 的真胜负）
              </span>
              <span className="font-mono text-[11px] text-slate-400">
                b = {summary.bOnlyNewPass} · c = {summary.cOnlyOldPass}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center font-mono">
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">A 对 & B 也对</div>
                <div className="mt-0.5 text-lg font-bold text-slate-200">{summary.bothPass} 题</div>
              </div>
              <div className="rounded-lg border border-rose-500/35 bg-rose-950/20 p-2.5">
                <div className="text-[10px] text-rose-300">c：旧对新错（退化！）</div>
                <div className="mt-0.5 text-lg font-bold text-rose-300">{summary.cOnlyOldPass} 题</div>
              </div>
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-2.5">
                <div className="text-[10px] text-emerald-300">b：旧错新对（净增益！）</div>
                <div className="mt-0.5 text-lg font-bold text-emerald-300">{summary.bOnlyNewPass} 题</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5">
                <div className="text-[10px] text-slate-400">A 错 & B 也错</div>
                <div className="mt-0.5 text-lg font-bold text-slate-400">{summary.bothFail} 题</div>
              </div>
            </div>
          </div>

          {/* 30-Case Matrix */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-100">
                30 题电商金标准逐题对照矩阵（已评 {revealedCount} / 30）
              </span>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                {(
                  [
                    { id: 'all', label: '全部 30 题' },
                    { id: 'discordant', label: `只看分歧题 (${summary.bOnlyNewPass + summary.cOnlyOldPass})` },
                    { id: 'failed', label: '只看方案 B 失败题' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterKind(f.id)}
                    className={`rounded px-2 py-0.5 transition ${
                      filterKind === f.id
                        ? 'bg-sky-500/20 font-semibold text-sky-200 ring-1 ring-sky-500/40'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
              {visibleOutcomes.map((o) => (
                <div
                  key={o.item.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                    o.pairKind === 'b_only'
                      ? 'border-emerald-500/40 bg-emerald-950/20'
                      : o.pairKind === 'a_only'
                        ? 'border-rose-500/40 bg-rose-950/20'
                        : 'border-slate-800 bg-slate-950/65'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="mr-2 font-mono text-[10px] text-sky-400">{o.item.id}</span>
                    <span className="mr-2 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {o.item.category}
                    </span>
                    <span className="text-slate-200">{o.item.prompt}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono text-[10px]">
                    <span className={o.passA ? 'text-emerald-300' : 'text-rose-400'}>
                      A:{o.passA ? 'PASS' : 'FAIL'}
                    </span>
                    <span className="text-slate-500">→</span>
                    <span className={o.passB ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                      B:{o.passB ? 'PASS' : 'FAIL'}
                    </span>
                    {o.pairKind === 'b_only' && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        b 净增
                      </span>
                    )}
                    {o.pairKind === 'a_only' && (
                      <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-rose-200">
                        c 退化
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
