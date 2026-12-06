'use client';

import { Bookmark, CheckCircle2, NotebookPen, Save } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { getAgentCraftDb } from '@/store/db';
import { notifyProgressUpdated } from './InteractiveSidebar';

export function ChapterNotesAndStatus({
  chapterId,
  chapterTitle,
}: {
  chapterId: string;
  chapterTitle: string;
}) {
  const mountedRef = useRef(true);
  const [completed, setCompleted] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    const init = async () => {
      try {
        const db = getAgentCraftDb();
        const [existingProgress, existingNote] = await Promise.all([
          db.chapterProgress.get(chapterId),
          db.notesAndBookmarks.get(`note:${chapterId}`),
        ]);
        if (!mountedRef.current) return;

        if (!existingProgress) {
          await db.chapterProgress.put({
            chapterId,
            status: 'reading',
            lastVisitedAt: new Date().toISOString(),
          });
          notifyProgressUpdated();
        } else {
          setCompleted(existingProgress.status === 'completed');
          await db.chapterProgress.put({
            ...existingProgress,
            lastVisitedAt: new Date().toISOString(),
          });
        }

        if (existingNote) {
          setBookmarked(true);
          setNoteText(existingNote.markdown);
        } else {
          setBookmarked(false);
          setNoteText('');
        }
      } catch {
        // Stay graceful if IndexedDB is blocked
      }
    };
    void init();
    return () => {
      mountedRef.current = false;
    };
  }, [chapterId]);

  const toggleCompleted = async () => {
    const next = !completed;
    setCompleted(next);
    try {
      const db = getAgentCraftDb();
      await db.chapterProgress.put({
        chapterId,
        status: next ? 'completed' : 'reading',
        lastVisitedAt: new Date().toISOString(),
      });
      notifyProgressUpdated();
    } catch {
      // ignore storage failures
    }
  };

  const toggleBookmark = async () => {
    const db = getAgentCraftDb();
    const id = `note:${chapterId}`;
    if (bookmarked && !noteText.trim()) {
      await db.notesAndBookmarks.delete(id);
      if (mountedRef.current) setBookmarked(false);
      notifyProgressUpdated();
      return;
    }
    await db.notesAndBookmarks.put({
      id,
      targetId: chapterId,
      title: chapterTitle,
      markdown: noteText.trim() || `已收藏章节：${chapterTitle}`,
      updatedAt: new Date().toISOString(),
    });
    if (mountedRef.current) {
      setBookmarked(true);
      setSavedNotice('已收藏至本地书签');
    }
    notifyProgressUpdated();
  };

  const saveNote = async () => {
    const db = getAgentCraftDb();
    const id = `note:${chapterId}`;
    await db.notesAndBookmarks.put({
      id,
      targetId: chapterId,
      title: chapterTitle,
      markdown: noteText.trim() || `学习笔记：${chapterTitle}`,
      updatedAt: new Date().toISOString(),
    });
    if (mountedRef.current) {
      setBookmarked(true);
      setSavedNotice('笔记已保存至本地 IndexedDB（可在「能力雷达与备份」导出 Markdown）');
    }
    notifyProgressUpdated();
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void toggleCompleted()}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
              completed
                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/50'
                : 'border border-slate-700 bg-slate-950 text-slate-200 hover:border-emerald-500/50 hover:text-emerald-200'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {completed ? '本章已掌握 ✓' : '标记本章已掌握'}
          </button>

          <button
            type="button"
            onClick={() => void toggleBookmark()}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
              bookmarked
                ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40'
                : 'border border-slate-700 bg-slate-950 text-slate-300 hover:border-amber-500/40'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
            {bookmarked ? '已收藏书签' : '收藏书签'}
          </button>

          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-950 px-3 py-1.5 font-medium text-sky-300 hover:border-sky-500/50"
          >
            <NotebookPen className="h-3.5 w-3.5" />
            {notesOpen ? '收起本章笔记' : '记学习笔记'}
          </button>
        </div>

        <Link href="/progress" className="text-[11px] text-slate-400 hover:text-sky-300">
          查看 7 维能力雷达 →
        </Link>
      </div>

      {notesOpen && (
        <div className="mt-3 space-y-2 border-t border-slate-800 pt-3">
          <label htmlFor={`note-input-${chapterId}`} className="block font-medium text-slate-300">
            本章学习笔记（支持 Markdown，本地 IndexedDB 持久化）
          </label>
          <textarea
            id={`note-input-${chapterId}`}
            rows={4}
            value={noteText}
            onChange={(e) => {
              setNoteText(e.target.value);
              setSavedNotice(null);
            }}
            placeholder="记录你的 C# 架构类比心得、实验踩坑记录或面试复习要点..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 font-mono text-xs text-slate-100"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void saveNote()}
              className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Save className="h-3.5 w-3.5" />
              保存笔记
            </button>
            {savedNotice && <span className="text-[11px] text-emerald-300">{savedNotice}</span>}
          </div>
        </div>
      )}
    </section>
  );
}
