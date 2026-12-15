'use client';

import { Award, CheckCircle2, Printer, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { DrillAttemptRecord, LabSubmissionRecord, SkillRadarPoint } from '@/store/db';

export interface ExpertCertificateCardProps {
  rankTitle: string;
  overallAvg: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
  passedLabs: LabSubmissionRecord[];
  independentSolvedCount: number;
  drillAttempts: DrillAttemptRecord[];
  radar: SkillRadarPoint[];
}

export function ExpertCertificateCard({
  rankTitle,
  overallAvg,
  completedChaptersCount,
  totalChaptersCount,
  passedLabs,
  independentSolvedCount,
  drillAttempts,
  radar,
}: ExpertCertificateCardProps) {
  const [learnerName, setLearnerName] = useState('AgentCraft 工程学员');
  const [issueDate, setIssueDate] = useState('—');
  useEffect(() => {
    setIssueDate(new Date().toISOString().slice(0, 10));
  }, []);
  const verifiedReceipts = passedLabs.filter((l) => l.verifiedVia === 'cli_receipt' && l.receiptHash);
  const passedIncidents = drillAttempts.filter((d) => d.kind === 'incident' && d.passed).length;
  const passedAdrs = drillAttempts.filter((d) => d.kind === 'adr' && d.passed).length;

  return (
    <section
      aria-label="专家工程能力认证证书"
      className="certificate-sheet relative overflow-hidden rounded-2xl border border-amber-400/35 bg-gradient-to-br from-slate-900 via-slate-900/95 to-sky-950/50 p-6 shadow-xl"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
              AGENTCRAFT · ENGINEERING MASTERY CERTIFICATE
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-slate-50">
              AI Agent 工程化能力成长证书
            </h2>
          </div>
        </div>

        <div className="print:hidden flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span>证书署名</span>
            <input
              type="text"
              value={learnerName}
              onChange={(e) => setLearnerName(e.target.value)}
              maxLength={40}
              aria-label="证书署名"
              className="w-36 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
            />
          </label>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-300"
          >
            <Printer className="h-3.5 w-3.5" />
            打印 / 导出 PDF 证书
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <div className="space-y-3 md:col-span-5">
          <div>
            <div className="text-[11px] text-slate-400">授予学员</div>
            <div className="mt-0.5 text-xl font-bold text-slate-50">
              {learnerName.trim() || 'AgentCraft 工程学员'}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 font-mono text-xs font-bold text-amber-200">
              {rankTitle}
            </span>
            <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-3 py-1 font-mono text-xs font-semibold text-sky-200">
              综合能力 {overallAvg}/100
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">体系章节掌握</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-slate-100">
                {completedChaptersCount} / {totalChaptersCount || 31}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">实验通关（含独立解题）</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-emerald-300">
                {passedLabs.length} 项（独立 {independentSolvedCount}）
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">生产故障排障演练</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-sky-300">
                {passedIncidents} / 7
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
              <div className="text-[10px] text-slate-400">架构权衡决策（ADR）</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-violet-300">
                {passedAdrs} / 7
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              本地实证签发 · 零伪造断言
            </span>
            <span className="font-mono">签发日期：{issueDate}</span>
          </div>
        </div>

        <div className="space-y-2.5 md:col-span-7">
          <div className="text-xs font-semibold text-slate-200">7 维工程能力分布（Stage 0 – Stage 6）</div>
          <div className="space-y-2">
            {radar.map((pt) => (
              <div key={pt.dimension} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300">{pt.label}</span>
                  <span className="font-mono text-sky-300">{pt.score}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400"
                    style={{ width: `${Math.min(100, Math.max(0, pt.score))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {verifiedReceipts.length > 0 && (
            <div className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2.5 text-[11px]">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                已核验 T3 离线工程收据（SHA-256 签名，共 {verifiedReceipts.length} 份）
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-[10px] text-emerald-300/90">
                {verifiedReceipts.slice(0, 6).map((r) => (
                  <span
                    key={r.labId}
                    className="rounded border border-emerald-500/30 bg-slate-950/70 px-2 py-0.5"
                  >
                    {r.labId} · {r.receiptHash?.slice(0, 12)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
