'use client';

import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Crosshair,
  Play,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import {
  INCIDENT_FLIGHT_RECORDERS,
  type IncidentFlightRecorder,
  type TraceSpan,
} from '@/lib/debugger/traces';

const DEBUGGER_STORAGE_KEY = 'agentcraft:debugger-solved:v1';

export function TraceDebugger() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedSpanId, setSelectedSpanId] = useState<string>(
    INCIDENT_FLIGHT_RECORDERS[0].brokenSpans[0].id
  );
  const [lockedCulprit, setLockedCulprit] = useState<Record<string, boolean>>({});
  const [wrongGuessMsg, setWrongGuessMsg] = useState<string | null>(null);
  const [selectedPatchId, setSelectedPatchId] = useState<Record<string, string>>({});
  const [solvedIds, setSolvedIds] = useState<Record<string, boolean>>({});
  const [viewingBroken, setViewingBroken] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DEBUGGER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { solved?: Record<string, boolean> };
      if (parsed.solved) {
        setSolvedIds(parsed.solved);
        setLockedCulprit(parsed.solved);
      }
    } catch {
      // stay graceful
    }
  }, []);

  const incident: IncidentFlightRecorder = INCIDENT_FLIGHT_RECORDERS[activeIdx];
  const isSolved = Boolean(solvedIds[incident.id]);
  const isFixedView = isSolved && !viewingBroken[incident.id];
  const spans = isFixedView ? incident.fixedSpans : incident.brokenSpans;
  const maxEndMs = Math.max(...spans.map((s) => s.startMs + s.durationMs), 1);
  const selectedSpan: TraceSpan =
    spans.find((s) => s.id === selectedSpanId) ?? spans[0];

  const isCulpritLocked = Boolean(lockedCulprit[incident.id]);
  const chosenPatch = incident.patches.find((p) => p.id === selectedPatchId[incident.id]);
  const solvedCount = INCIDENT_FLIGHT_RECORDERS.filter((inc) => solvedIds[inc.id]).length;

  const switchIncident = (idx: number) => {
    setActiveIdx(idx);
    const nextInc = INCIDENT_FLIGHT_RECORDERS[idx];
    const nextFixed = Boolean(solvedIds[nextInc.id]) && !viewingBroken[nextInc.id];
    const nextSpans = nextFixed ? nextInc.fixedSpans : nextInc.brokenSpans;
    setSelectedSpanId(nextSpans[0].id);
    setWrongGuessMsg(null);
  };

  const lockSelectedAsCulprit = () => {
    if (selectedSpan.id === incident.culpritSpanId) {
      setLockedCulprit((p) => ({ ...p, [incident.id]: true }));
      setWrongGuessMsg(null);
    } else {
      setWrongGuessMsg(
        `「${selectedSpan.name}」还不是真正触发雪崩/漏洞的肇事节点。提示：${selectedSpan.clueHint}`
      );
    }
  };

  const applyAndReplayPatch = () => {
    if (!chosenPatch?.correct) return;
    const nextSolved = { ...solvedIds, [incident.id]: true };
    setSolvedIds(nextSolved);
    setViewingBroken((p) => ({ ...p, [incident.id]: false }));
    setSelectedSpanId(incident.fixedSpans[0].id);
    try {
      window.localStorage.setItem(DEBUGGER_STORAGE_KEY, JSON.stringify({ solved: nextSolved }));
    } catch {
      // ignore
    }
  };

  const brokenTotalMs = incident.brokenSpans[0]?.durationMs ?? 1;
  const brokenCost = incident.brokenSpans[0]?.costUsd ?? 0.01;
  const fixedTotalMs = incident.fixedSpans[0]?.durationMs ?? 1;
  const fixedCost = incident.fixedSpans[0]?.costUsd ?? 0.005;

  return (
    <div className="space-y-5">
      {/* Incident Switcher Strip */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
            <Activity className="h-4 w-4" />
            6 场真实线上事故黑匣子（点击切换案发现场）
          </span>
          <span className="font-mono text-emerald-300">
            已定责并重放修复：{solvedCount} / {INCIDENT_FLIGHT_RECORDERS.length} 场
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {INCIDENT_FLIGHT_RECORDERS.map((inc, idx) => {
            const solved = Boolean(solvedIds[inc.id]);
            const active = idx === activeIdx;
            return (
              <button
                key={inc.id}
                type="button"
                onClick={() => switchIncident(idx)}
                className={`rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                    : solved
                      ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
                      : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className={inc.severity === 'P0' ? 'text-rose-400 font-bold' : 'text-amber-300'}>
                    {inc.severity} · Stage {inc.stage}
                  </span>
                  {solved && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                </div>
                <div className="mt-1 line-clamp-1 font-semibold">{inc.title}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Flight Recorder Header */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono font-bold text-rose-300">
                {incident.severity} 事故现场
              </span>
              <span className="font-mono text-[11px] text-amber-300">{incident.alertSymptom}</span>
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-slate-50">{incident.title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{incident.plainBrief}</p>
          </div>
          <Link
            href={incident.chapterHref}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-sky-300 hover:border-sky-500/50"
          >
            复盘原章：{incident.chapterLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Before/After KPI banner when solved */}
        {isSolved && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/40 bg-emerald-950/25 px-4 py-3 text-xs">
            <div className="inline-flex items-center gap-2 font-semibold text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              {isFixedView
                ? `黑匣子修复重放成功！耗时 ${brokenTotalMs}ms → ${fixedTotalMs}ms，单次成本 $${brokenCost.toFixed(3)} → $${fixedCost.toFixed(3)}`
                : '当前正在回看原始故障黑匣子（已定责修复记录已保留）'}
            </div>
            <button
              type="button"
              onClick={() => {
                const nextBroken = !viewingBroken[incident.id];
                setViewingBroken((p) => ({ ...p, [incident.id]: nextBroken }));
                setSelectedSpanId(
                  nextBroken ? incident.brokenSpans[0].id : incident.fixedSpans[0].id
                );
              }}
              className="rounded border border-emerald-500/40 bg-slate-950 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-slate-800"
            >
              {isFixedView ? '切回故障现场对比' : '切回修复后重放视图'}
            </button>
          </div>
        )}

        {/* Waterfall Timeline + Span Payload Inspector */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Waterfall */}
          <div className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/75 p-3 lg:col-span-7">
            <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
              <span className="font-semibold text-slate-200">
                {isFixedView ? '✅ 修复后 OTel Trace 瀑布时间轴' : '🔥 事故现场 OTel Trace 瀑布时间轴（点击逐个排查 Span）'}
              </span>
              <span className="font-mono">总窗口：{maxEndMs} ms</span>
            </div>

            {spans.map((sp) => {
              const leftPct = Math.min(92, (sp.startMs / maxEndMs) * 100);
              const widthPct = Math.max(4, Math.min(100 - leftPct, (sp.durationMs / maxEndMs) * 100));
              const isSelected = sp.id === selectedSpan.id;
              const barColor =
                sp.status === 'error'
                  ? 'bg-rose-500'
                  : sp.status === 'warn'
                    ? 'bg-amber-400'
                    : 'bg-emerald-500';

              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setSelectedSpanId(sp.id);
                    setWrongGuessMsg(null);
                  }}
                  className={`block w-full rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                    isSelected
                      ? 'border-sky-400 bg-sky-500/15'
                      : 'border-slate-800/80 bg-slate-900/60 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="truncate font-mono text-[11px] font-medium text-slate-100"
                      style={{ paddingLeft: `${sp.depth * 14}px` }}
                    >
                      {sp.depth > 0 ? '└ ' : ''}
                      {sp.name}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {sp.durationMs}ms · {sp.tokens > 0 ? `${sp.tokens.toLocaleString('en-US')} tok` : '0 tok'}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${barColor}`}
                      style={{ marginLeft: `${leftPct}%`, width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Span Detail Inspector */}
          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-sky-300">{selectedSpan.name}</span>
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  selectedSpan.status === 'error'
                    ? 'bg-rose-500/20 text-rose-300'
                    : selectedSpan.status === 'warn'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {selectedSpan.kind} · {selectedSpan.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
                <div className="text-[10px] text-slate-400">耗时</div>
                <div className="text-slate-100">{selectedSpan.durationMs}ms</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
                <div className="text-[10px] text-slate-400">Tokens</div>
                <div className="text-slate-100">{selectedSpan.tokens.toLocaleString('en-US')}</div>
              </div>
              <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
                <div className="text-[10px] text-slate-400">成本</div>
                <div className="text-amber-300">${selectedSpan.costUsd.toFixed(3)}</div>
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11px] font-semibold text-slate-300">Span 原始属性载荷（OTel Attributes）：</div>
              <pre className="overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-2.5 font-mono text-[11px] text-sky-100">
                {selectedSpan.payload}
              </pre>
            </div>

            <div className="rounded-lg border border-sky-500/25 bg-sky-950/20 p-2.5 text-[11px] leading-relaxed text-sky-100">
              <strong className="text-sky-300">排查线索：</strong>
              {selectedSpan.clueHint}
            </div>

            {!isFixedView && !isCulpritLocked && (
              <button
                type="button"
                onClick={lockSelectedAsCulprit}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-2 font-semibold text-slate-950 hover:bg-rose-400"
              >
                <Crosshair className="h-4 w-4" />
                锁定当前 Span 为案发现场真凶
              </button>
            )}

            {wrongGuessMsg && (
              <div className="rounded-lg border border-amber-500/35 bg-amber-950/25 p-2.5 text-[11px] text-amber-200">
                {wrongGuessMsg}
              </div>
            )}

            {isCulpritLocked && !isFixedView && (
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/25 p-2.5 text-[11px] text-emerald-200">
                ✅ 真凶已精准锁定！请在下方选择最小工程 Patch 并重放验证。
              </div>
            )}
          </div>
        </div>

        {/* Step 2: Patch Selection & Replay */}
        {isCulpritLocked && !isSolved && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/10 p-4 space-y-3 text-xs">
            <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-200">
              <Wrench className="h-4 w-4 text-emerald-400" />
              第二步 · 选择最小工程修复补丁（Patch）并重放黑匣子
            </div>

            <div className="space-y-2">
              {incident.patches.map((patch) => {
                const picked = selectedPatchId[incident.id] === patch.id;
                return (
                  <button
                    key={patch.id}
                    type="button"
                    onClick={() => setSelectedPatchId((p) => ({ ...p, [incident.id]: patch.id }))}
                    className={`block w-full rounded-lg border p-3 text-left transition ${
                      picked
                        ? patch.correct
                          ? 'border-emerald-400 bg-emerald-950/40'
                          : 'border-rose-400 bg-rose-950/35'
                        : 'border-slate-800 bg-slate-950/75 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-semibold text-slate-100">
                      <InlineCodeText text={patch.label} />
                    </div>
                    <pre className="mt-1.5 overflow-auto rounded border border-slate-800 bg-slate-950 p-2 font-mono text-[11px] text-sky-100">
                      {patch.diffPreview}
                    </pre>
                  </button>
                );
              })}
            </div>

            {chosenPatch && (
              <div
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-[11px] ${
                  chosenPatch.correct
                    ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-100'
                    : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                }`}
              >
                <span className="inline-flex items-start gap-1.5">
                  {chosenPatch.correct ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertOctagon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  <InlineCodeText text={chosenPatch.explanation} />
                </span>
                {chosenPatch.correct && (
                  <button
                    type="button"
                    onClick={applyAndReplayPatch}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500 px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
                  >
                    <Play className="h-3.5 w-3.5" />
                    应用补丁并重放黑匣子
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
