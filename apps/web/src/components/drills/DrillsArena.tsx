'use client';

import {
  AlertOctagon,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  FileCode2,
  Flag,
  Flame,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RedTeamCtfArena } from '@/components/drills/RedTeamCtfArena';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import { notifyProgressUpdated } from '@/components/workbench/InteractiveSidebar';
import { useCopyFeedback } from '@/hooks/useCopyFeedback';
import { getAgentCraftDb, type DrillAttemptRecord } from '@/store/db';

export interface IncidentDrillView {
  id: string;
  stage: number;
  severity: 'P0' | 'P1';
  title: string;
  plainSummary: string;
  chapterHref: string;
  chapterLabel: string;
  alertLog: string;
  options: string[];
  correctIndex: number;
  rootCause: string;
  postmortemGate: string;
}

export interface AdrOptionView {
  id: string;
  label: string;
  recommended: boolean;
  scores: {
    cost: number;
    latency: number;
    safety: number;
    maintainability: number;
  };
  threeMonthOutcome: string;
}

export interface AdrDrillView {
  id: string;
  stage: number;
  title: string;
  plainSummary: string;
  chapterHref: string;
  chapterLabel: string;
  constraints: string[];
  options: AdrOptionView[];
  adrTemplate: string;
}

export function DrillsArena({
  incidents,
  adrs,
}: {
  incidents: IncidentDrillView[];
  adrs: AdrDrillView[];
}) {
  const [tab, setTab] = useState<'incidents' | 'adrs' | 'ctf'>('incidents');
  const [incidentPicks, setIncidentPicks] = useState<Record<string, number>>({});
  const [adrPicks, setAdrPicks] = useState<Record<string, string>>({});
  const [completedDrills, setCompletedDrills] = useState<Map<string, DrillAttemptRecord>>(new Map());
  const { copiedKey: copiedAdrId, copy } = useCopyFeedback();

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const list = await getAgentCraftDb().drillAttempts.toArray();
        if (!active) return;
        const map = new Map<string, DrillAttemptRecord>();
        for (const item of list) {
          map.set(item.drillId, item);
        }
        setCompletedDrills(map);
      } catch {
        // ignore storage errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const submitIncident = async (inc: IncidentDrillView, optionIdx: number) => {
    setIncidentPicks((prev) => ({ ...prev, [inc.id]: optionIdx }));
    const passedNow = optionIdx === inc.correctIndex;
    const scoreNow = passedNow ? 100 : 0;
    try {
      const db = getAgentCraftDb();
      const prev = await db.drillAttempts.get(inc.id);
      const record: DrillAttemptRecord = {
        drillId: inc.id,
        kind: 'incident',
        stage: inc.stage,
        passed: Boolean(prev?.passed) || passedNow,
        selectedOption: String(optionIdx),
        score: Math.max(prev?.score ?? 0, scoreNow),
        completedAt: new Date().toISOString(),
      };
      await db.drillAttempts.put(record);
      if (!passedNow) {
        const cardId = `incident:${inc.id}`;
        const existingCard = await db.reviewCards.get(cardId);
        if (!existingCard) {
          const now = new Date().toISOString();
          await db.reviewCards.put({
            cardId,
            sourceKind: 'incident',
            stage: inc.stage,
            prompt: `${inc.title} — ${inc.plainSummary}`,
            answer: inc.options[inc.correctIndex],
            explanation: `${inc.rootCause} ${inc.postmortemGate}`,
            chapterHref: inc.chapterHref,
            easeFactor: 2.5,
            intervalDays: 1,
            repetitions: 0,
            nextReviewAt: now,
            updatedAt: now,
          });
        }
      }
      setCompletedDrills((prevMap) => new Map(prevMap).set(inc.id, record));
      notifyProgressUpdated();
    } catch {
      // stay graceful
    }
  };

  const submitAdr = async (adr: AdrDrillView, opt: AdrOptionView) => {
    setAdrPicks((prev) => ({ ...prev, [adr.id]: opt.id }));
    const avgScore = Math.round(
      (opt.scores.cost + opt.scores.latency + opt.scores.safety + opt.scores.maintainability) / 4
    );
    try {
      const db = getAgentCraftDb();
      const prev = await db.drillAttempts.get(adr.id);
      const record: DrillAttemptRecord = {
        drillId: adr.id,
        kind: 'adr',
        stage: adr.stage,
        passed: Boolean(prev?.passed) || opt.recommended,
        selectedOption: opt.id,
        score: Math.max(prev?.score ?? 0, avgScore),
        completedAt: new Date().toISOString(),
      };
      await db.drillAttempts.put(record);
      setCompletedDrills((prevMap) => new Map(prevMap).set(adr.id, record));
      notifyProgressUpdated();
    } catch {
      // stay graceful
    }
  };

  const passedIncidentCount = incidents.filter((i) => completedDrills.get(i.id)?.passed).length;
  const passedAdrCount = adrs.filter((a) => completedDrills.get(a.id)?.passed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-xs">
        <div role="tablist" aria-label="实战演练类型切换" className="flex flex-1 flex-wrap gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'incidents'}
            onClick={() => setTab('incidents')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition ${
              tab === 'incidents'
                ? 'bg-rose-500 text-white'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Flame className="h-4 w-4" />
            On-Call 生产故障排障演练（已通关 {passedIncidentCount}/{incidents.length}）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'adrs'}
            onClick={() => setTab('adrs')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition ${
              tab === 'adrs'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Compass className="h-4 w-4" />
            高级架构决策沙盘 ADR（{passedAdrCount}/{adrs.length}）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ctf'}
            onClick={() => setTab('ctf')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition ${
              tab === 'ctf'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Flag className="h-4 w-4" />
            红队安全 CTF 攻防靶场（8 关）
          </button>
        </div>
      </div>

      {tab === 'ctf' ? (
        <RedTeamCtfArena />
      ) : tab === 'incidents' ? (
        <div className="space-y-5">
          {incidents.map((inc) => {
            const picked = incidentPicks[inc.id];
            const submitted = typeof picked === 'number';
            const isCorrect = picked === inc.correctIndex;
            const prevPassed = completedDrills.get(inc.id)?.passed ?? false;

            return (
              <article
                key={inc.id}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                        inc.severity === 'P0'
                          ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40'
                          : 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40'
                      }`}
                    >
                      {inc.severity} 报警
                    </span>
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-sky-300">
                      Stage {inc.stage}
                    </span>
                    {prevPassed && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        已成功止血通关
                      </span>
                    )}
                  </div>
                  <Link href={inc.chapterHref} className="text-[11px] text-sky-300 hover:underline">
                    关联课程：{inc.chapterLabel} →
                  </Link>
                </div>

                <h2 className="mt-2.5 text-base font-bold text-slate-50">{inc.title}</h2>
                <p className="mt-1 text-slate-300">
                  <InlineCodeText text={inc.plainSummary} />
                </p>

                <pre className="mt-3 overflow-x-auto rounded-lg border border-rose-500/30 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-rose-200">
                  {inc.alertLog.trim()}
                </pre>

                <div className="mt-3 space-y-2">
                  <div className="font-semibold text-slate-200">你是值班架构师，请立刻选择止血与根治方案：</div>
                  {inc.options.map((opt, idx) => {
                    const chosen = picked === idx;
                    const right = idx === inc.correctIndex;
                    const cls = submitted
                      ? right
                        ? 'border-emerald-500/70 bg-emerald-950/30 text-emerald-100'
                        : chosen
                          ? 'border-rose-500/70 bg-rose-950/30 text-rose-100'
                          : 'border-slate-800 bg-slate-950/40 text-slate-400'
                      : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-sky-500/50';
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => void submitIncident(inc, idx)}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left transition ${cls}`}
                      >
                        <span>
                          {String.fromCharCode(65 + idx)}. <InlineCodeText text={opt} />
                        </span>
                        {submitted && right && (
                          <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                            正确根治
                          </span>
                        )}
                        {submitted && chosen && !right && (
                          <span className="shrink-0 rounded bg-rose-500/25 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-200">
                            你的选择
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div
                    className={`mt-3 rounded-lg border p-3.5 leading-relaxed ${
                      isCorrect
                        ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-100'
                        : 'border-amber-500/40 bg-amber-950/20 text-amber-100'
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 font-semibold">
                      {isCorrect ? (
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <AlertOctagon className="h-4 w-4 text-amber-400" />
                      )}
                      {isCorrect
                        ? '精准止血！你抓住了生产事故的真正根因。'
                        : '该方案无法彻底止血（本事故已自动加入你的 SM-2 间隔复习队列）：'}
                    </div>
                    <p className="mt-1.5 text-slate-200">
                      <strong>根因复盘：</strong>
                      <InlineCodeText text={inc.rootCause} />
                    </p>
                    <p className="mt-1 text-sky-200">
                      <strong>
                        <InlineCodeText text={inc.postmortemGate} />
                      </strong>
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          {adrs.map((adr) => {
            const pickedId = adrPicks[adr.id];
            const pickedOpt = adr.options.find((o) => o.id === pickedId) ?? null;
            const prevPassed = completedDrills.get(adr.id)?.passed ?? false;

            return (
              <article
                key={adr.id}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                      ADR 决策沙盘 · Stage {adr.stage}
                    </span>
                    {prevPassed && (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        已作出最优架构拍板
                      </span>
                    )}
                  </div>
                  <Link href={adr.chapterHref} className="text-[11px] text-sky-300 hover:underline">
                    关联课程：{adr.chapterLabel} →
                  </Link>
                </div>

                <h2 className="mt-2.5 text-base font-bold text-slate-50">{adr.title}</h2>
                <p className="mt-1 text-slate-300">{adr.plainSummary}</p>

                <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-950/15 p-3">
                  <div className="font-semibold text-amber-300">业务与合规硬约束（不能妥协的条件）：</div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-200">
                    {adr.constraints.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 space-y-2">
                  <div className="font-semibold text-slate-200">
                    作为首席架构师，请拍板一种落地方案（选后模拟上线 3 个月后的真实后果）：
                  </div>
                  {adr.options.map((opt) => {
                    const active = pickedId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => void submitAdr(adr, opt)}
                        className={`flex w-full items-start justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left transition ${
                          active
                            ? opt.recommended
                              ? 'border-emerald-500/70 bg-emerald-950/30 text-emerald-100'
                              : 'border-amber-500/70 bg-amber-950/30 text-amber-100'
                            : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-sky-500/50'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && (
                          <span className="shrink-0 font-mono text-[10px]">
                            {opt.recommended ? '✓ 最优权衡' : '⚠ 存在隐患'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {pickedOpt && (
                  <div className="mt-4 space-y-3 rounded-xl border border-slate-700 bg-slate-950/80 p-4">
                    <div className="flex items-center gap-2 font-semibold text-slate-100">
                      {pickedOpt.recommended ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-400" />
                      )}
                      上线 3 个月后真实线上后果推演
                    </div>

                    <p className="leading-relaxed text-slate-200">{pickedOpt.threeMonthOutcome}</p>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {(
                        [
                          { label: '成本经济性', val: pickedOpt.scores.cost },
                          { label: '响应延迟 SLA', val: pickedOpt.scores.latency },
                          { label: '安全与合规', val: pickedOpt.scores.safety },
                          { label: '长期可维护性', val: pickedOpt.scores.maintainability },
                        ] as const
                      ).map((m) => (
                        <div key={m.label} className="rounded-lg border border-slate-800 bg-slate-900 p-2.5">
                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                            <span>{m.label}</span>
                            <span className="font-mono font-bold text-sky-300">{m.val}</span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                m.val >= 80 ? 'bg-emerald-400' : m.val >= 50 ? 'bg-amber-400' : 'bg-rose-400'
                              }`}
                              style={{ width: `${m.val}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-lg border border-sky-500/30 bg-slate-900/90 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
                          <FileCode2 className="h-3.5 w-3.5" />
                          可复用的生产级 ADR 文档模板（Architecture Decision Record）
                        </span>
                        <button
                          type="button"
                          onClick={() => copy(adr.adrTemplate.trim(), adr.id)}
                          className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
                        >
                          {copiedAdrId === adr.id ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedAdrId === adr.id ? '已复制 ADR' : '复制 ADR'}
                        </button>
                      </div>
                      <pre className="mt-2 whitespace-pre-wrap font-mono text-[11px] text-slate-200">
                        {adr.adrTemplate.trim()}
                      </pre>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <div className="flex justify-end">
        <Link
          href="/progress"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:underline"
        >
          查看 7 维能力雷达与 SM-2 间隔复习队列
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
