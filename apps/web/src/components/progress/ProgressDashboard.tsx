'use client';

import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bookmark,
  CheckCircle2,
  Download,
  FileText,
  Flame,
  FlaskConical,
  RotateCcw,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ExpertCertificateCard } from '@/components/progress/ExpertCertificateCard';
import { LearningHeatmapCard } from '@/components/progress/LearningHeatmapCard';
import { Sm2ReviewQueue, type GlossarySeedCard } from '@/components/progress/Sm2ReviewQueue';

const SkillRadarChart = dynamic(
  () => import('@/components/progress/SkillRadarChart').then((m) => m.SkillRadarChart),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[280px] w-full items-center justify-center text-xs text-slate-500">
        正在载入 7 维能力雷达...
      </div>
    ),
  }
);
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import { notifyProgressUpdated } from '@/components/workbench/InteractiveSidebar';
import { ReceiptImporterCard } from '@/components/workbench/ReceiptImporterCard';
import { buildExpertDossierMarkdown, determineMasteryRank } from '@/lib/progress/export-dossier';
import type { VerifiedCliReceipt } from '@/lib/receipt/verify-receipt';
import {
  computeSkillRadar,
  getAgentCraftDb,
  type ChapterProgressRecord,
  type DrillAttemptRecord,
  type LabSubmissionRecord,
  type NoteBookmarkRecord,
  type QuizAttemptRecord,
  type ReviewCardRecord,
  type SkillRadarPoint,
} from '@/store/db';
import {
  exportLearnerBackup,
  exportNotesAsMarkdown,
  importLearnerBackup,
} from '@/store/export-import';

export interface ProgressChapterMeta {
  id: string;
  stage: number;
  order: number;
  title: string;
  href: string;
  quizId?: string;
}

export interface ProgressQuizMeta {
  id: string;
  title: string;
  questions: Array<{
    id: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

export interface ProgressDashboardProps {
  chapters?: ProgressChapterMeta[];
  quizzes?: ProgressQuizMeta[];
  glossarySeeds?: GlossarySeedCard[];
}

const EMPTY_CHAPTERS: ProgressChapterMeta[] = [];
const EMPTY_QUIZZES: ProgressQuizMeta[] = [];
const EMPTY_GLOSSARY_SEEDS: GlossarySeedCard[] = [];

export function ProgressDashboard({
  chapters = EMPTY_CHAPTERS,
  quizzes = EMPTY_QUIZZES,
  glossarySeeds = EMPTY_GLOSSARY_SEEDS,
}: ProgressDashboardProps = {}) {
  const mountedRef = useRef(true);
  const refreshSeqRef = useRef(0);
  const chartBoxRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [chartWidth, setChartWidth] = useState(320);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [radar, setRadar] = useState<SkillRadarPoint[]>(() =>
    computeSkillRadar({ chapterProgress: [], labSubmissions: [], quizAttempts: [] })
  );
  const [completedChapters, setCompletedChapters] = useState<ChapterProgressRecord[]>([]);
  const [passedLabs, setPassedLabs] = useState<LabSubmissionRecord[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptRecord[]>([]);
  const [drillAttempts, setDrillAttempts] = useState<DrillAttemptRecord[]>([]);
  const [reviewCards, setReviewCards] = useState<ReviewCardRecord[]>([]);
  const [notes, setNotes] = useState<NoteBookmarkRecord[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [importText, setImportText] = useState('');

  const refresh = async (isCancelled?: () => boolean) => {
    const seq = ++refreshSeqRef.current;
    try {
      const db = getAgentCraftDb();
      const [chapterProgress, labSubmissions, attempts, savedNotes, drillsList, cardsList] =
        await Promise.all([
          db.chapterProgress.toArray(),
          db.labSubmissions.toArray(),
          db.quizAttempts.toArray(),
          db.notesAndBookmarks.toArray(),
          db.drillAttempts.toArray(),
          db.reviewCards.toArray(),
        ]);
      if (isCancelled?.() || !mountedRef.current || seq !== refreshSeqRef.current) return;
      setRadar(computeSkillRadar({ chapterProgress, labSubmissions, quizAttempts: attempts }));
      setCompletedChapters(chapterProgress.filter((c) => c.status === 'completed'));
      setPassedLabs(
        labSubmissions.filter((l) => l.totalAssertions > 0 && l.passedAssertions === l.totalAssertions)
      );
      setQuizAttempts(attempts);
      setDrillAttempts(drillsList);
      setReviewCards(cardsList);
      setNotes(savedNotes);
    } catch {
      if (mountedRef.current && seq === refreshSeqRef.current) {
        setStatusMsg('读取本地 IndexedDB 进度失败，请检查浏览器存储权限。');
      }
    }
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

  useEffect(() => {
    const el = chartBoxRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 0) {
        setChartWidth(Math.min(420, Math.max(250, Math.floor(w))));
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [mounted]);

  const chapterById = useMemo(
    () => new Map(chapters.map((c) => [c.id, c])),
    [chapters]
  );

  const chapterByQuizId = useMemo(() => {
    const map = new Map<string, ProgressChapterMeta>();
    for (const ch of chapters) {
      if (ch.quizId) map.set(ch.quizId, ch);
    }
    return map;
  }, [chapters]);

  const quizById = useMemo(
    () => new Map(quizzes.map((q) => [q.id, q])),
    [quizzes]
  );

  const wrongQuestions = useMemo(() => {
    const items: Array<{
      key: string;
      quizTitle: string;
      chapterLabel: string;
      chapterHref: string;
      prompt: string;
      selectedText: string;
      correctText: string;
      explanation: string;
      completedAt: string;
    }> = [];

    for (const attempt of quizAttempts) {
      const quiz = quizById.get(attempt.quizId);
      if (!quiz) continue;
      const chapter = chapterByQuizId.get(attempt.quizId);
      quiz.questions.forEach((q, idx) => {
        const chosen = attempt.answers[idx];
        if (typeof chosen === 'number' && chosen >= 0 && chosen !== q.correctIndex) {
          items.push({
            key: `${attempt.quizId}:${q.id}`,
            quizTitle: quiz.title,
            chapterLabel: chapter ? `Ch ${chapter.stage}.${chapter.order} · ${chapter.title}` : quiz.title,
            chapterHref: chapter?.href ?? '/learn/stage-00/ch-00-01',
            prompt: q.prompt,
            selectedText: q.options[chosen] ?? `选项 ${chosen + 1}`,
            correctText: q.options[q.correctIndex] ?? `选项 ${q.correctIndex + 1}`,
            explanation: q.explanation,
            completedAt: attempt.completedAt,
          });
        }
      });
    }
    return items.sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }, [quizAttempts, quizById, chapterByQuizId]);

  const independentSolvedCount = useMemo(
    () => passedLabs.filter((l) => l.solvedMode === 'challenge').length,
    [passedLabs]
  );

  const passedDrillsCount = useMemo(
    () => drillAttempts.filter((d) => d.passed).length,
    [drillAttempts]
  );

  const overallAvg = useMemo(
    () => (radar.length > 0 ? Math.round(radar.reduce((acc, r) => acc + r.score, 0) / radar.length) : 0),
    [radar]
  );

  const activityTimestamps = useMemo(
    () => [
      ...completedChapters.map((c) => c.lastVisitedAt),
      ...passedLabs.map((l) => l.updatedAt),
      ...quizAttempts.map((q) => q.completedAt),
      ...drillAttempts.map((d) => d.completedAt),
      ...reviewCards.map((r) => r.updatedAt),
    ],
    [completedChapters, passedLabs, quizAttempts, drillAttempts, reviewCards]
  );

  const handleExportDossier = () => {
    const md = buildExpertDossierMarkdown({
      radar,
      completedChapters,
      passedLabs,
      quizAttempts,
      drillAttempts,
      reviewCards,
    });
    triggerDownload('agentcraft-expert-dossier.md', md, 'text/markdown');
    setStatusMsg('已导出专家成长与工程能力档案（可直接用于简历/晋升答辩素材）。');
  };

  useEffect(() => {
    if (wrongQuestions.length === 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const db = getAgentCraftDb();
        const existing = await db.reviewCards.toArray();
        if (cancelled) return;
        const existingIds = new Set(existing.map((c) => c.cardId));
        const now = new Date().toISOString();
        const toAdd: ReviewCardRecord[] = [];
        for (const wq of wrongQuestions) {
          const cardId = `quiz:${wq.key}`;
          if (existingIds.has(cardId)) continue;
          const stageMatch = wq.chapterHref.match(/stage-0?(\d)/);
          toAdd.push({
            cardId,
            sourceKind: 'quiz',
            stage: stageMatch ? Number(stageMatch[1]) : 0,
            prompt: wq.prompt,
            answer: wq.correctText,
            explanation: wq.explanation,
            chapterHref: wq.chapterHref,
            easeFactor: 2.5,
            intervalDays: 1,
            repetitions: 0,
            nextReviewAt: now,
            updatedAt: now,
          });
        }
        if (toAdd.length > 0 && !cancelled) {
          await db.reviewCards.bulkPut(toAdd);
          const nextCards = await db.reviewCards.toArray();
          if (!cancelled && mountedRef.current) setReviewCards(nextCards);
        }
      } catch {
        // stay graceful
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [wrongQuestions]);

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
    try {
      const json = await exportLearnerBackup(getAgentCraftDb());
      if (!mountedRef.current) return;
      triggerDownload('agentcraft-backup.json', json, 'application/json');
      setStatusMsg('已导出学习进度 JSON 备份。');
    } catch {
      if (mountedRef.current) setStatusMsg('导出 JSON 备份失败，请检查浏览器存储权限。');
    }
  };

  const handleExportNotes = async () => {
    try {
      const md = await exportNotesAsMarkdown(getAgentCraftDb());
      if (!mountedRef.current) return;
      triggerDownload('agentcraft-notes.md', md, 'text/markdown');
      setStatusMsg('已导出个人学习笔记 Markdown 手册。');
    } catch {
      if (mountedRef.current) setStatusMsg('导出 Markdown 笔记失败，请检查浏览器存储权限。');
    }
  };

  const handleImportJson = async () => {
    try {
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
    } catch {
      if (mountedRef.current) setStatusMsg('导入失败：本地 IndexedDB 写入异常。');
    }
  };

  const handleDeleteNote = async (noteId: string, noteTitle: string) => {
    setDeletingId(noteId);
    try {
      const db = getAgentCraftDb();
      await db.notesAndBookmarks.delete(noteId);
      await refresh();
      if (!mountedRef.current) return;
      notifyProgressUpdated();
      setStatusMsg(`已删除笔记「${noteTitle}」。`);
    } catch {
      if (mountedRef.current) setStatusMsg(`删除笔记「${noteTitle}」失败，请稍后重试。`);
    } finally {
      if (mountedRef.current) setDeletingId((cur) => (cur === noteId ? null : cur));
    }
  };

  const handleReceiptImported = async (receipt: VerifiedCliReceipt) => {
    try {
      const db = getAgentCraftDb();
      await db.transaction('rw', db.labSubmissions, async () => {
        const existing = await db.labSubmissions.get(receipt.labId);
        await db.labSubmissions.put({
          labId: receipt.labId,
          codeFiles: existing?.codeFiles ?? {},
          passedAssertions: receipt.passed,
          totalAssertions: receipt.total,
          verifiedVia: 'cli_receipt',
          solvedMode: existing?.solvedMode,
          receiptHash: receipt.receiptHash,
          updatedAt: new Date().toISOString(),
        });
      });
      await refresh();
      if (!mountedRef.current) return;
      notifyProgressUpdated();
      setStatusMsg(`已同步 T3 实验室 ${receipt.labId} 的离线验收收据！`);
    } catch {
      if (mountedRef.current) setStatusMsg('同步离线验收收据失败，请检查本地存储。');
    }
  };

  const isCompactChart = chartWidth < 340;
  const rankLabel = determineMasteryRank(overallAvg);

  return (
    <div className="space-y-6">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-50">7 维专家能力雷达与本地进度管理</h1>
          <p className="mt-1 text-sm text-slate-400">
            全部进度、错题复习记录、笔记与代码草稿保存在本地 IndexedDB，支持原子校验 JSON 备份迁移与 Markdown 笔记导出。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportDossier}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Award className="h-3.5 w-3.5" />
            导出专家成长档案
          </button>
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
        <div className="print:hidden rounded-lg border border-sky-500/30 bg-sky-950/30 px-4 py-2.5 text-xs text-sky-200">
          {statusMsg}
        </div>
      )}

      <section className="print:hidden grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 p-4 lg:col-span-5">
          <div className="mb-2 text-xs font-semibold text-sky-300">7 维专家能力星图</div>
          <div ref={chartBoxRef} className="flex w-full max-w-[420px] justify-center overflow-hidden">
            {mounted ? (
              <SkillRadarChart data={radar} width={chartWidth} isCompact={isCompactChart} />
            ) : (
              <div className="flex h-[280px] w-full items-center justify-center text-xs text-slate-500">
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
            {independentSolvedCount > 0 && (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Trophy className="h-3.5 w-3.5 text-emerald-400" />
                独立挑战 {independentSolvedCount} 项
              </span>
            )}
            {passedDrillsCount > 0 && (
              <span className="inline-flex items-center gap-1 text-rose-300">
                <Flame className="h-3.5 w-3.5 text-rose-400" />
                排障/ADR {passedDrillsCount} 场
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Bookmark className="h-3.5 w-3.5 text-amber-400" />
              笔记与书签 {notes.length} 条
            </span>
          </div>
          <div className="mt-2 rounded-full border border-sky-500/30 bg-sky-950/30 px-3 py-1 text-[11px] font-medium text-sky-200">
            当前段位：{determineMasteryRank(overallAvg)}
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

      <ExpertCertificateCard
        rankTitle={rankLabel}
        overallAvg={overallAvg}
        completedChaptersCount={completedChapters.length}
        totalChaptersCount={chapters.length || 31}
        passedLabs={passedLabs}
        independentSolvedCount={independentSolvedCount}
        drillAttempts={drillAttempts}
        radar={radar}
      />

      <LearningHeatmapCard timestamps={activityTimestamps} />

      <div className="print:hidden space-y-6">
        <Sm2ReviewQueue
          cards={reviewCards}
          glossarySeeds={glossarySeeds}
          onUpdated={async () => {
            await refresh();
          }}
        />

      {quizzes.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100">
              <RotateCcw className="h-4 w-4 text-rose-400" />
              错题本与间隔复习
              {wrongQuestions.length > 0 && (
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[11px] text-rose-300">
                  {wrongQuestions.length} 题待攻克
                </span>
              )}
            </h2>
            <span className="text-[11px] text-slate-400">
              已完成 {quizAttempts.length} / {quizzes.length} 套章节自测
            </span>
          </div>

          {wrongQuestions.length > 0 ? (
            <>
              <p className="mt-1.5 text-[11px] text-slate-400">
                建议在 24 小时与 7 天后点击跳转回原章节重做测验，全部答对后该题将自动移出错题本。
              </p>
              <div className="mt-3 space-y-2.5">
                {wrongQuestions.map((item) => (
                  <div
                    key={item.key}
                    className="rounded-lg border border-rose-500/25 bg-slate-950/70 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                        {item.chapterLabel}
                      </span>
                      <Link
                        href={item.chapterHref}
                        className="inline-flex items-center gap-1 rounded border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-300 hover:bg-sky-500/20"
                      >
                        重做本章测验
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                    <p className="mt-2 font-medium text-slate-100">
                      <InlineCodeText text={item.prompt} />
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded border border-rose-500/30 bg-rose-950/25 px-2.5 py-1.5 text-[11px] text-rose-200">
                        <span className="font-semibold text-rose-300">你的选择：</span>
                        <InlineCodeText text={item.selectedText} />
                      </div>
                      <div className="rounded border border-emerald-500/30 bg-emerald-950/25 px-2.5 py-1.5 text-[11px] text-emerald-200">
                        <span className="font-semibold text-emerald-300">正确答案：</span>
                        <InlineCodeText text={item.correctText} />
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                      <span className="font-semibold text-sky-300">专家解析：</span>
                      <InlineCodeText text={item.explanation} />
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : quizAttempts.length > 0 ? (
            <p className="mt-2 rounded-lg border border-emerald-500/25 bg-emerald-950/20 px-3 py-2 text-[11px] text-emerald-200">
              当前已作答的 {quizAttempts.length} 套章节自测全部零错题，掌握扎实！继续挑战后续章节吧。
            </p>
          ) : (
            <p className="mt-2 text-[11px] text-slate-400">
              完成任意章节底部的「章节自测」后，答错的题目会自动归集到这里，方便按间隔复习法定向复盘。
            </p>
          )}
        </section>
      )}

      {notes.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-amber-200">
            <Bookmark className="h-4 w-4 text-amber-400" />
            已保存的个人学习笔记与书签（{notes.length}）
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {notes.map((n) => {
              const targetChapter = chapterById.get(n.targetId);
              return (
                <div key={n.id} className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                  <div className="flex items-start justify-between gap-2">
                    {targetChapter ? (
                      <Link
                        href={targetChapter.href}
                        className="inline-flex items-center gap-1 font-semibold text-sky-300 hover:text-sky-200 hover:underline"
                      >
                        <span>
                          Ch {targetChapter.stage}.{targetChapter.order} · {n.title}
                        </span>
                        <ArrowRight className="h-3 w-3 shrink-0" />
                      </Link>
                    ) : (
                      <div className="font-semibold text-slate-100">{n.title}</div>
                    )}
                    <button
                      type="button"
                      disabled={deletingId === n.id}
                      onClick={() => void handleDeleteNote(n.id, n.title)}
                      aria-label={`删除笔记 ${n.title}`}
                      className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-40"
                      title="删除此笔记"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-[11px] text-slate-300">
                    {n.markdown || '（仅收藏书签，尚未填写正文笔记）'}
                  </p>
                </div>
              );
            })}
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
    </div>
  );
}
