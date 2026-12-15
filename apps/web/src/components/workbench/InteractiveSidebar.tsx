'use client';

import { Bookmark, CheckCircle2, ChevronDown, ChevronRight, CircleDot } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getAgentCraftDb } from '@/store/db';

export interface SidebarChapterItem {
  id: string;
  stageSlug: string;
  stage: number;
  order: number;
  masteryLevel: string;
  title: string;
  shopPilotVersion?: string;
}

export interface SidebarStageGroup {
  stage: number;
  title: string;
  chapters: SidebarChapterItem[];
}

export const PROGRESS_UPDATED_EVENT = 'agentcraft:progress-updated';

export function notifyProgressUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROGRESS_UPDATED_EVENT));
  }
}

export function InteractiveSidebar({
  groups,
  currentChapterId,
  currentStage,
}: {
  groups: SidebarStageGroup[];
  currentChapterId: string;
  currentStage: number;
}) {
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set());
  const [readingIds, setReadingIds] = useState<Set<string>>(() => new Set());
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(() => new Set());
  const [openStages, setOpenStages] = useState<Set<number>>(() => new Set([currentStage]));

  useEffect(() => {
    setOpenStages((prev) => {
      if (prev.has(currentStage)) return prev;
      const next = new Set(prev);
      next.add(currentStage);
      return next;
    });
  }, [currentStage]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const db = getAgentCraftDb();
        const [progress, notes] = await Promise.all([
          db.chapterProgress.toArray(),
          db.notesAndBookmarks.toArray(),
        ]);
        if (!active) return;
        const done = new Set<string>();
        const reading = new Set<string>();
        for (const p of progress) {
          if (p.status === 'completed') done.add(p.chapterId);
          else if (p.status === 'reading') reading.add(p.chapterId);
        }
        const marks = new Set<string>(notes.map((n) => n.targetId));
        setCompletedIds(done);
        setReadingIds(reading);
        setBookmarkedIds(marks);
      } catch {
        // IndexedDB unavailable in restricted environments; stay graceful
      }
    };
    void load();
    const handler = () => void load();
    window.addEventListener(PROGRESS_UPDATED_EVENT, handler);
    return () => {
      active = false;
      window.removeEventListener(PROGRESS_UPDATED_EVENT, handler);
    };
  }, [currentChapterId]);

  const totalChapters = groups.reduce((acc, g) => acc + g.chapters.length, 0);
  const completedCount = completedIds.size;
  const pct = totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;

  const toggleStage = (stage: number) => {
    setOpenStages((prev) => {
      const next = new Set(prev);
      if (next.has(stage)) next.delete(stage);
      else next.add(stage);
      return next;
    });
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-slate-100">循序渐进学习地图</span>
        <span className="font-mono text-[10px] text-emerald-300">
          已掌握 {completedCount}/{totalChapters}
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-400 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-2 flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-slate-500">
        <span>L1 小白破冰</span>
        <span>· L2 工程入门</span>
        <span>· L3 架构实战</span>
        <span>· L4 专家前沿</span>
      </div>

      <div className="mt-3 space-y-2.5">
        {groups.map((group) => {
          const isOpen = openStages.has(group.stage);
          const stageDone = group.chapters.filter((c) => completedIds.has(c.id)).length;
          return (
            <div key={group.stage} className="border-t border-slate-800/70 pt-2 first:border-t-0 first:pt-0">
              <button
                type="button"
                onClick={() => toggleStage(group.stage)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-1 text-left font-mono text-[10px] font-semibold uppercase tracking-wide text-sky-400 hover:text-sky-300"
              >
                <span className="inline-flex items-center gap-1 truncate">
                  {isOpen ? <ChevronDown className="h-3 w-3 shrink-0" /> : <ChevronRight className="h-3 w-3 shrink-0" />}
                  <span className="truncate">{group.title}</span>
                </span>
                <span className="shrink-0 text-slate-400">
                  {stageDone}/{group.chapters.length}
                </span>
              </button>

              {isOpen && (
                <ul className="mt-1.5 space-y-1">
                  {group.chapters.map((ch) => {
                    const isCurrent = ch.id === currentChapterId;
                    const isDone = completedIds.has(ch.id);
                    const isReading = readingIds.has(ch.id);
                    const isMarked = bookmarkedIds.has(ch.id);
                    return (
                      <li key={ch.id}>
                        <Link
                          href={`/learn/${ch.stageSlug}/${ch.id}`}
                          className={`block rounded-md px-2 py-1.5 transition ${
                            isCurrent
                              ? 'bg-sky-500/20 font-medium text-sky-100 ring-1 ring-sky-500/40'
                              : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              {isDone ? (
                                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                              ) : isReading ? (
                                <CircleDot className="h-3 w-3 text-sky-400" />
                              ) : null}
                              <span>
                                Ch {ch.stage}.{ch.order} · {ch.masteryLevel}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1">
                              {isMarked && <Bookmark className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />}
                              {ch.shopPilotVersion && <span className="text-amber-400">{ch.shopPilotVersion}</span>}
                            </span>
                          </div>
                          <div className="mt-0.5 leading-snug">{ch.title}</div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
