'use client';

import { Bookmark, CheckCircle2, Download, FileText, FlaskConical, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from 'recharts';
import { notifyProgressUpdated } from '@/components/workbench/InteractiveSidebar';
import { ReceiptImporterCard } from '@/components/workbench/ReceiptImporterCard';
import type { VerifiedCliReceipt } from '@/lib/receipt/verify-receipt';
import {
  computeSkillRadar,
  getAgentCraftDb,
  type ChapterProgressRecord,
  type LabSubmissionRecord,
  type NoteBookmarkRecord,
  type SkillRadarPoint,
} from '@/store/db';
import {
  exportLearnerBackup,
  exportNotesAsMarkdown,
  importLearnerBackup,
} from '@/store/export-import';

export function ProgressDashboard() {
  const mountedRef = useRef(true);
  const [mounted, setMounted] = useState(false);
  const [radar, setRadar] = useState<SkillRadarPoint[]>(() =>
    computeSkillRadar({ chapterProgress: [], labSubmissions: [], quizAttempts: [] })
  );
  const [completedChapters, setCompletedChapters] = useState<ChapterProgressRecord[]>([]);
  const [passedLabs, setPassedLabs] = useState<LabSubmissionRecord[]>([]);
  const [notes, setNotes] = useState<NoteBookmarkRecord[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [importText, setImportText] = useState('');

  const refresh = async (isCancelled?: () => boolean) => {
    const db = getAgentCraftDb();
    const [chapterProgress, labSubmissions, quizAttempts, savedNotes] = await Promise.all([
      db.chapterProgress.toArray(),
      db.labSubmissions.toArray(),
      db.quizAttempts.toArray(),
      db.notesAndBookmarks.toArray(),
    ]);
    if (isCancelled?.() || !mountedRef.current) return;
    setRadar(computeSkillRadar({ chapterProgress, labSubmissions, quizAttempts }));
    setCompletedChapters(chapterProgress.filter((c) => c.status === 'completed'));
    setPassedLabs(
      labSubmissions.filter((l) => l.totalAssertions > 0 && l.passedAssertions === l.totalAssertions)
    );
    setNotes(savedNotes);
  };

  useEffect(() => {
    mountedRef.current = true;
    setMounted(true);
    let cancelled = false;
    void refresh(() => cancelled);
    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, []);

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = async () => {
    const json = await exportLearnerBackup(getAgentCraftDb());
    if (!mountedRef.current) return;
    triggerDownload('agentcraft-backup.json', json, 'application/json');
    setStatusMsg('已导出学习进度 JSON 备份。');
  };

  const handleExportNotes = async () => {
    const md = await exportNotesAsMarkdown(getAgentCraftDb());
    if (!mountedRef.current) return;
    triggerDownload('agentcraft-notes.md', md, 'text/markdown');
    setStatusMsg('已导出个人学习笔记 Markdown 手册。');
  };

  const handleImportJson = async () => {
    const res = await importLearnerBackup(getAgentCraftDb(), importText);
    if (!mountedRef.current) return;
    if (!res.ok) {
      setStatusMsg(`导入失败（原数据未受影响）：${res.error}`);
      return;
    }
    await refresh();
    if (!mountedRef.current) return;
    notifyProgressUpdated();
    setStatusMsg(`导入成功：${JSON.stringify(res.importedCounts)}`);
    setImportText('');
  };

  const handleReceiptImported = async (receipt: VerifiedCliReceipt) => {
    const db = getAgentCraftDb();
    await db.labSubmissions.put({
      labId: receipt.labId,
      codeFiles: {},
      passedAssertions: receipt.passed,
      totalAssertions: receipt.total,
      verifiedVia: 'cli_receipt',
      receiptHash: receipt.receiptHash,
      updatedAt: new Date().toISOString(),
    });
    await refresh();
    if (!mountedRef.current) return;
    notifyProgressUpdated();
    setStatusMsg(`已同步 T3 实验室 ${receipt.labId} 的离线验收收据！`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">7 维专家能力雷达与本地进度管理</h1>
          <p className="mt-1 text-sm text-slate-400">
            全部进度、笔记与代码草稿保存在本地 IndexedDB，支持原子校验 JSON 备份迁移与 Markdown 笔记导出。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Download className="h-3.5 w-3.5" />
            导出 JSON 备份
          </button>
          <button
            type="button"
            onClick={() => void handleExportNotes()}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <FileText className="h-3.5 w-3.5" />
            导出 Markdown 笔记
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-sky-500/30 bg-sky-950/30 px-4 py-2.5 text-xs text-sky-200">
          {statusMsg}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 p-4 lg:col-span-5">
          <div className="mb-2 text-xs font-semibold text-sky-300">7 维专家能力星图</div>
          <div className="flex w-full justify-center overflow-x-auto">
            {mounted ? (
              <RadarChart id="skill-radar-chart" width={420} height={300} outerRadius="62%" data={radar}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="label" tick={{ fill: '#cbd5e1', fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 9 }} />
                <Radar
                  name="能力值"
                  dataKey="score"
                  stroke="#38bdf8"
                  fill="#0ea5e9"
                  fillOpacity={0.35}
                />
              </RadarChart>
            ) : (
              <div className="flex h-[300px] w-[420px] items-center justify-center text-xs text-slate-500">
                正在载入 7 维能力雷达...
              </div>
            )}
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-3 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              已掌握 {completedChapters.length} 章
            </span>
            <span className="inline-flex items-center gap-1">
              <FlaskConical className="h-3.5 w-3.5 text-sky-400" />
              已通关 {passedLabs.length} 项实验
            </span>
            <span className="inline-flex items-center gap-1">
              <Bookmark className="h-3.5 w-3.5 text-amber-400" />
              笔记与书签 {notes.length} 条
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
          {radar.map((item) => (
            <div key={item.dimension} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">
                  Stage {item.stage} · {item.label}
                </span>
                <span className="font-mono text-sky-300">{item.score} / 100</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all"
                  style={{ width: `${item.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {notes.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-amber-200">
            <Bookmark className="h-4 w-4 text-amber-400" />
            已保存的个人学习笔记与书签（{notes.length}）
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {notes.map((n) => (
              <div key={n.id} className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-semibold text-slate-100">{n.title}</div>
                <p className="mt-1 whitespace-pre-wrap text-[11px] text-slate-300">{n.markdown}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Upload className="h-4 w-4 text-sky-400" />
          导入备份 JSON（强 Schema 原子校验）
        </h2>
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder='粘贴 agentcraft-backup.json 内容...'
          className="mt-3 h-28 w-full rounded-md border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-200"
        />
        <button
          type="button"
          onClick={() => void handleImportJson()}
          className="mt-2 rounded-md bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
        >
          校验并导入
        </button>
      </section>

      <ReceiptImporterCard onVerified={handleReceiptImported} />
    </div>
  );
}
