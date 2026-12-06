'use client';

import { ArrowRight, History } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getAgentCraftDb } from '@/store/db';

interface ChapterLookup {
  id: string;
  stageSlug: string;
  stage: number;
  order: number;
  title: string;
}

export function ResumeLearningBanner({ chapters }: { chapters: ChapterLookup[] }) {
  const [resumeState, setResumeState] = useState<{
    chapter: ChapterLookup;
    completedCount: number;
    passedLabsCount: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const db = getAgentCraftDb();
        const [progress, labs] = await Promise.all([
          db.chapterProgress.toArray(),
          db.labSubmissions.toArray(),
        ]);
        if (!active || progress.length === 0) return;

        const sorted = [...progress].sort((a, b) => b.lastVisitedAt.localeCompare(a.lastVisitedAt));
        const latest = sorted[0];
        const matched = chapters.find((c) => c.id === latest.chapterId);
        if (!matched) return;

        const completedCount = progress.filter((p) => p.status === 'completed').length;
        const passedLabsCount = labs.filter(
          (l) => l.totalAssertions > 0 && l.passedAssertions === l.totalAssertions
        ).length;
        setResumeState({ chapter: matched, completedCount, passedLabsCount });
      } catch {
        // ignore if IndexedDB unavailable
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [chapters]);

  if (!resumeState) return null;

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-950/20 px-5 py-3.5 text-xs">
      <div className="flex items-center gap-2.5 text-emerald-100">
        <History className="h-4 w-4 shrink-0 text-emerald-400" />
        <div>
          <div className="font-semibold">
            欢迎回来！上次学习到 Ch {resumeState.chapter.stage}.{resumeState.chapter.order}：{resumeState.chapter.title}
          </div>
          <div className="mt-0.5 text-[11px] text-emerald-300/80">
            已完成 {resumeState.completedCount} / {chapters.length} 章 · 已通过 {resumeState.passedLabsCount} 项实验室验收
          </div>
        </div>
      </div>
      <Link
        href={`/learn/${resumeState.chapter.stageSlug}/${resumeState.chapter.id}`}
        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 font-semibold text-slate-950 hover:bg-emerald-400"
      >
        继续上次学习
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
