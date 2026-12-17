'use client';

import {
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  StepForward,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useCopyFeedback } from '@/hooks/useCopyFeedback';
import {
  compileFlowToCSharp,
  compileFlowToPython,
  simulateFlowExecution,
  STUDIO_BLOCKS,
  STUDIO_SCENARIOS,
  STUDIO_TEMPLATES,
  type FlowSimulationResult,
  type StudioBlockId,
  type StudioPacketScenario,
} from '@/lib/studio/flow-engine';

export function AgentFlowStudio() {
  const [activeBlocks, setActiveBlocks] = useState<StudioBlockId[]>(STUDIO_TEMPLATES[2].blocks);
  const [scenarioId, setScenarioId] = useState<StudioPacketScenario['id']>('prompt_injection');
  const [simResult, setSimResult] = useState<FlowSimulationResult | null>(null);
  const [visibleSteps, setVisibleSteps] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedStepIdx, setSelectedStepIdx] = useState(0);
  const [bottomTab, setBottomTab] = useState<'trace' | 'python' | 'csharp'>('trace');
  const { copiedKey, copy } = useCopyFeedback();

  // Keep blocks in canonical pipeline order so edges always flow cleanly left-to-right
  const orderedBlocks = useMemo(
    () => STUDIO_BLOCKS.filter((b) => activeBlocks.includes(b.id)),
    [activeBlocks]
  );

  const pythonCode = useMemo(
    () => compileFlowToPython(orderedBlocks.map((b) => b.id)),
    [orderedBlocks]
  );
  const csharpCode = useMemo(
    () => compileFlowToCSharp(orderedBlocks.map((b) => b.id)),
    [orderedBlocks]
  );

  useEffect(() => {
    if (!isPlaying || !simResult) return;
    if (visibleSteps >= simResult.steps.length) {
      setIsPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      const next = Math.min(simResult.steps.length, visibleSteps + 1);
      setVisibleSteps(next);
      setSelectedStepIdx(next - 1);
    }, 360);
    return () => clearTimeout(timer);
  }, [isPlaying, visibleSteps, simResult]);

  const toggleBlock = (id: StudioBlockId) => {
    if (id === 'user_input') return;
    setIsPlaying(false);
    setSimResult(null);
    setVisibleSteps(0);
    setSelectedStepIdx(0);
    setActiveBlocks((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const applyTemplate = (blocks: StudioBlockId[]) => {
    setIsPlaying(false);
    setSimResult(null);
    setVisibleSteps(0);
    setSelectedStepIdx(0);
    setActiveBlocks(blocks);
  };

  const runSimulation = (autoPlay: boolean) => {
    const res = simulateFlowExecution(
      orderedBlocks.map((b) => b.id),
      scenarioId
    );
    setSimResult(res);
    setBottomTab('trace');
    if (autoPlay) {
      setVisibleSteps(1);
      setSelectedStepIdx(0);
      setIsPlaying(true);
    } else {
      setVisibleSteps(res.steps.length);
      setSelectedStepIdx(res.steps.length - 1);
      setIsPlaying(false);
    }
  };

  const stepForward = () => {
    if (!simResult) {
      const res = simulateFlowExecution(
        orderedBlocks.map((b) => b.id),
        scenarioId
      );
      setSimResult(res);
      setVisibleSteps(1);
      setSelectedStepIdx(0);
      setIsPlaying(false);
      return;
    }
    setIsPlaying(false);
    const next = Math.min(simResult.steps.length, visibleSteps + 1);
    setVisibleSteps(next);
    setSelectedStepIdx(next - 1);
  };

  const downloadCompiled = (lang: 'python' | 'csharp') => {
    const content = lang === 'python' ? pythonCode : csharpCode;
    const filename = lang === 'python' ? 'shoppilot_pipeline.py' : 'ShopPilotCompiledPipeline.cs';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Layout coordinates for up to 10 blocks in 2 clean rows of 5
  const nodePositions = orderedBlocks.map((b, idx) => {
    const row = Math.floor(idx / 5);
    const col = idx % 5;
    return {
      block: b,
      x: 24 + col * 168,
      y: row === 0 ? 32 : 148,
      w: 142,
      h: 72,
    };
  });

  const shownSteps = simResult ? simResult.steps.slice(0, visibleSteps) : [];
  const activeStep = shownSteps[selectedStepIdx] ?? shownSteps[shownSteps.length - 1] ?? null;
  const finished = Boolean(simResult && visibleSteps >= simResult.steps.length);

  return (
    <div className="space-y-5">
      {/* Control Bar: Templates + Scenario + Run */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-300">一键载入模板：</span>
            {STUDIO_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                title={tpl.desc}
                onClick={() => applyTemplate(tpl.blocks)}
                className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-200 transition hover:border-sky-500/50 hover:bg-slate-800"
              >
                {tpl.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-sky-300">
            画布积木：{orderedBlocks.length} / {STUDIO_BLOCKS.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-slate-300">注入测试数据包：</span>
            {STUDIO_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                title={sc.plainSummary}
                onClick={() => {
                  setScenarioId(sc.id);
                  setIsPlaying(false);
                  setSimResult(null);
                  setVisibleSteps(0);
                  setSelectedStepIdx(0);
                }}
                className={`rounded-lg border px-2.5 py-1 text-[11px] transition ${
                  scenarioId === sc.id
                    ? 'border-sky-400 bg-sky-500/20 font-semibold text-sky-100'
                    : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => runSimulation(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Play className="h-3.5 w-3.5" />
              运行数据包流转
            </button>
            <button
              type="button"
              onClick={stepForward}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 font-medium text-sky-200 hover:bg-sky-500/25"
            >
              <StepForward className="h-3.5 w-3.5" />
              单步执行
            </button>
            {simResult && (
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setSimResult(null);
                  setVisibleSteps(0);
                  setSelectedStepIdx(0);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-slate-300 hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Block Palette */}
        <aside className="space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-4">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
              <Cpu className="h-4 w-4" />
              10 大工程积木库（勾选拼装流水线）
            </span>
          </div>
          <div className="max-h-[460px] space-y-1.5 overflow-y-auto pr-1 text-xs">
            {STUDIO_BLOCKS.map((block) => {
              const enabled = activeBlocks.includes(block.id);
              return (
                <div
                  key={block.id}
                  className={`rounded-xl border p-2.5 transition ${
                    enabled
                      ? 'border-sky-500/40 bg-sky-950/25'
                      : 'border-slate-800 bg-slate-950/60 opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={enabled}
                        disabled={block.required}
                        onChange={() => toggleBlock(block.id)}
                        className="mt-0.5 h-3.5 w-3.5 accent-sky-500"
                      />
                      <div>
                        <div className="font-semibold text-slate-100">
                          {block.name}
                          <span className="ml-1.5 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                            Stage {block.stage}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                          {block.plainRole}
                        </p>
                        <div className="mt-1 text-[10px] text-emerald-300/90">
                          C# 类比：{block.csharpAnalogy}
                        </div>
                      </div>
                    </label>
                    <Link
                      href={block.chapterHref}
                      className="shrink-0 text-[10px] text-sky-400 hover:underline"
                    >
                      原章
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right: Interactive SVG Flow Canvas + Compiled Code / Trace */}
        <div className="space-y-4 lg:col-span-8">
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
                <Sparkles className="h-4 w-4 text-sky-400" />
                实时可视化 Agent 数据流画布
              </span>
              {finished && simResult && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    simResult.verdict === 'breach'
                      ? 'bg-rose-500/20 text-rose-200'
                      : simResult.verdict === 'degraded'
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  {simResult.verdict === 'breach' ? (
                    <ShieldAlert className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {simResult.verdictTitle}
                </span>
              )}
            </div>

            <div className="viz-dark-canvas overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90 p-3">
              <svg
                viewBox="0 0 880 250"
                role="group"
                aria-label="可视化 Agent 编排画布与实时数据包流转图"
                className="mx-auto h-auto w-full min-w-[640px]"
              >
                <defs>
                  <marker id="studioArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
                  </marker>
                </defs>

                {/* Connecting edges */}
                {nodePositions.slice(0, -1).map((from, idx) => {
                  const to = nodePositions[idx + 1];
                  const activeEdge = idx < visibleSteps - 1;
                  const sameRow = from.y === to.y;
                  return sameRow ? (
                    <line
                      key={`${from.block.id}-${to.block.id}`}
                      x1={from.x + from.w}
                      y1={from.y + from.h / 2}
                      x2={to.x - 2}
                      y2={to.y + to.h / 2}
                      stroke={activeEdge ? '#38bdf8' : '#334155'}
                      strokeWidth={activeEdge ? 2.4 : 1.5}
                      markerEnd="url(#studioArrow)"
                    />
                  ) : (
                    <path
                      key={`${from.block.id}-${to.block.id}`}
                      d={`M ${from.x + from.w / 2} ${from.y + from.h} L ${from.x + from.w / 2} 124 L ${to.x + to.w / 2} 124 L ${to.x + to.w / 2} ${to.y - 2}`}
                      fill="none"
                      stroke={activeEdge ? '#38bdf8' : '#334155'}
                      strokeWidth={activeEdge ? 2.4 : 1.5}
                      markerEnd="url(#studioArrow)"
                    />
                  );
                })}

                {/* Nodes */}
                {nodePositions.map((pos, idx) => {
                  const stepInfo = shownSteps.find((s) => s.blockId === pos.block.id && s.status !== 'breach');
                  const isCurrent = idx === visibleSteps - 1 && visibleSteps > 0;
                  const strokeColor =
                    stepInfo?.status === 'blocked'
                      ? '#f59e0b'
                      : stepInfo?.status === 'warn'
                        ? '#f43f5e'
                        : stepInfo?.status === 'pass'
                          ? '#10b981'
                          : '#38bdf8';
                  const fillColor = isCurrent
                    ? '#0c4a6e'
                    : stepInfo?.status === 'blocked'
                      ? '#451a03'
                      : stepInfo?.status === 'warn'
                        ? '#4c0519'
                        : stepInfo?.status === 'pass'
                          ? '#064e3b'
                          : '#0f172a';

                  return (
                    <g
                      key={pos.block.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`节点 ${pos.block.name}`}
                      onClick={() => {
                        const foundIdx = shownSteps.findIndex((s) => s.blockId === pos.block.id);
                        if (foundIdx >= 0) setSelectedStepIdx(foundIdx);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          const foundIdx = shownSteps.findIndex((s) => s.blockId === pos.block.id);
                          if (foundIdx >= 0) setSelectedStepIdx(foundIdx);
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <rect
                        x={pos.x}
                        y={pos.y}
                        width={pos.w}
                        height={pos.h}
                        rx={10}
                        fill={fillColor}
                        stroke={strokeColor}
                        strokeWidth={isCurrent ? 2.6 : 1.5}
                      />
                      <text
                        x={pos.x + pos.w / 2}
                        y={pos.y + 27}
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="11.5"
                        fontWeight="700"
                      >
                        {pos.block.shortName}
                      </text>
                      <text
                        x={pos.x + pos.w / 2}
                        y={pos.y + 46}
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="9.5"
                      >
                        {stepInfo
                          ? stepInfo.status === 'blocked'
                            ? '🛡️ 拦截生效'
                            : stepInfo.status === 'warn'
                              ? '⚠️ 风险透传'
                              : `✓ ${stepInfo.latencyMs}ms`
                          : pos.block.category}
                      </text>
                      {isCurrent && (
                        <circle cx={pos.x + pos.w - 12} cy={pos.y + 12} r="5" fill="#38bdf8" />
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>

            {finished && simResult && (
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">总链路耗时</div>
                  <div className="font-mono font-bold text-sky-300">{simResult.totalLatencyMs} ms</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">KV 缓存命中率</div>
                  <div className="font-mono font-bold text-emerald-300">{simResult.cacheHitPct}%</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-2">
                  <div className="text-[10px] text-slate-400">本轮预估成本</div>
                  <div className="font-mono font-bold text-amber-300">
                    ${simResult.estimatedCostUsd.toFixed(4)}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Bottom: Trace Inspector + Live Python/C# Compiler */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-2.5 text-xs">
              <div role="tablist" aria-label="执行日志与实时编译切换" className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'trace', label: '数据包流转 X 光快照' },
                    { id: 'python', label: '实时编译：Python (asyncio)' },
                    { id: 'csharp', label: '实时编译：C# (.NET 9)' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={bottomTab === t.id}
                    onClick={() => setBottomTab(t.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      bottomTab === t.id
                        ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {(bottomTab === 'python' || bottomTab === 'csharp') && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => copy(bottomTab === 'python' ? pythonCode : csharpCode, bottomTab)}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    {copiedKey === bottomTab ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === bottomTab ? '已复制代码' : '复制编译代码'}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadCompiled(bottomTab)}
                    className="inline-flex items-center gap-1 rounded bg-sky-500 px-2.5 py-1 text-[11px] font-semibold text-slate-950 hover:bg-sky-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    下载文件
                  </button>
                </div>
              )}
            </div>

            {bottomTab === 'trace' ? (
              <div className="p-4 space-y-3 text-xs">
                {shownSteps.length === 0 ? (
                  <p className="py-6 text-center text-slate-400">
                    点击上方「运行数据包流转」或「单步执行」，实时查看每一步上下文 JSON 快照与防线判定结果；随时可切到右侧标签直接导出你当前画布的 Python / C# (.NET 9) 代码！
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="space-y-1.5 md:col-span-6">
                      {shownSteps.map((st, i) => (
                        <button
                          key={`${st.blockId}-${i}`}
                          type="button"
                          onClick={() => setSelectedStepIdx(i)}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition ${
                            selectedStepIdx === i
                              ? 'border-sky-400 bg-sky-500/15'
                              : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                          }`}
                        >
                          <span className="truncate font-medium text-slate-100">
                            {i + 1}. {st.blockName}
                          </span>
                          <span
                            className={`shrink-0 font-mono text-[10px] font-bold ${
                              st.status === 'breach'
                                ? 'text-rose-400'
                                : st.status === 'blocked'
                                  ? 'text-amber-300'
                                  : st.status === 'warn'
                                    ? 'text-rose-300'
                                    : 'text-emerald-400'
                            }`}
                          >
                            {st.status.toUpperCase()} · {st.latencyMs}ms
                          </span>
                        </button>
                      ))}
                    </div>

                    {activeStep && (
                      <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3 md:col-span-6">
                        <div className="font-semibold text-sky-300">{activeStep.blockName}</div>
                        <p className="leading-relaxed text-slate-200">{activeStep.summary}</p>
                        <div className="text-[10px] text-slate-400">节点上下文载荷快照：</div>
                        <pre className="overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-[11px] text-sky-100">
                          {activeStep.contextSnapshot}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-0">
                <div className="flex items-center gap-1.5 border-b border-slate-800 bg-slate-950/70 px-4 py-1.5 font-mono text-[11px] text-slate-400">
                  <Code2 className="h-3.5 w-3.5 text-sky-400" />
                  {bottomTab === 'python'
                    ? 'shoppilot_pipeline.py（随画布勾选实时同步编译）'
                    : 'ShopPilotCompiledPipeline.cs（ASP.NET Core 9 + Microsoft.Extensions.AI）'}
                </div>
                <pre className="max-h-96 overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-sky-100">
                  {bottomTab === 'python' ? pythonCode : csharpCode}
                </pre>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
