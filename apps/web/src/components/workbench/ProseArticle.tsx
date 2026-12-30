'use client';

import { AlertTriangle, ArrowRight, BookOpenCheck, Code2, Lightbulb, ListTree, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import type { HeadingTocItem } from '@/lib/syntax/highlight';

export interface GlossaryQuickEntry {
  id: string;
  term: string;
  stage: number;
  chapterHref: string;
  chapterLabel: string;
  plainExplain: string;
  csharpAnalogy: string;
  pitfall: string;
}

export function ProseArticle({
  html,
  headings = [],
  glossaryTerms = {},
}: {
  html: string;
  headings?: HeadingTocItem[];
  glossaryTerms?: Record<string, GlossaryQuickEntry>;
}) {
  const articleRef = useRef<HTMLElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const [activeTermId, setActiveTermId] = useState<string | null>(null);
  const glossaryCount = Object.keys(glossaryTerms).length;
  const activeEntry = activeTermId ? glossaryTerms[activeTermId] ?? null : null;

  useEffect(() => {
    setActiveTermId(null);
  }, [html]);

  useEffect(() => {
    if (!activeTermId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveTermId(null);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (!(e.target instanceof Node)) return;
      if (popoverRef.current?.contains(e.target)) return;
      const el = e.target instanceof Element ? e.target : e.target.parentElement;
      if (el?.closest('button.glossary-term')) return;
      setActiveTermId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [activeTermId]);

  useEffect(() => {
    const root = articleRef.current;
    if (!root) return;

    const cleanups: Array<() => void> = [];
    const blocks = root.querySelectorAll<HTMLPreElement>('pre.code-block');
    blocks.forEach((pre) => {
      if (pre.querySelector('.prose-copy-btn')) return;
      const lang = pre.getAttribute('data-lang') ?? '';
      if (lang === 'text') return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'prose-copy-btn absolute top-1.5 right-24 rounded border border-slate-700 bg-slate-900/90 px-2 py-0.5 font-mono text-[10px] text-slate-300 transition hover:border-sky-500/50 hover:text-sky-200';
      btn.textContent = '复制';
      btn.setAttribute('aria-label', '复制代码块');

      let resetTimer: ReturnType<typeof setTimeout> | null = null;
      let disposed = false;
      const onClick = () => {
        const codeEl = pre.querySelector('code');
        const text = codeEl?.textContent ?? '';
        if (text && typeof navigator !== 'undefined' && navigator.clipboard) {
          void navigator.clipboard
            .writeText(text)
            .then(() => {
              if (disposed) return;
              btn.textContent = '已复制 ✓';
              if (resetTimer) clearTimeout(resetTimer);
              resetTimer = setTimeout(() => {
                if (!disposed) btn.textContent = '复制';
              }, 1500);
            })
            .catch(() => {
              // ignore clipboard permission rejections
            });
        }
      };
      btn.addEventListener('click', onClick);
      pre.appendChild(btn);
      cleanups.push(() => {
        disposed = true;
        if (resetTimer) clearTimeout(resetTimer);
        btn.removeEventListener('click', onClick);
        btn.remove();
      });
    });

    const onTermClick = (ev: Event) => {
      const target = ev.target;
      const el = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;
      if (!el) return;
      const btn = el.closest<HTMLButtonElement>('button.glossary-term');
      if (!btn) return;
      const id = btn.getAttribute('data-glossary-id');
      if (id) setActiveTermId((prev) => (prev === id ? null : id));
    };
    root.addEventListener('click', onTermClick);

    return () => {
      root.removeEventListener('click', onTermClick);
      cleanups.forEach((fn) => fn());
    };
  }, [html]);

  const h2Headings = headings.filter((h) => h.level === 2);

  return (
    <div className="space-y-3">
      {h2Headings.length >= 2 && (
        <nav
          aria-label="本章内容目录"
          className="rounded-xl border border-slate-800/90 bg-slate-900/50 px-4 py-3 text-xs"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
              <ListTree className="h-3.5 w-3.5 text-sky-400" />
              本章导览目录
            </span>
            {glossaryCount > 0 && (
              <span className="inline-flex items-center gap-1 text-[11px] text-sky-300/90">
                <Lightbulb className="h-3 w-3 text-amber-300" />
                正文带虚线专业词（{glossaryCount} 个）均可点击看大白话解释
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {h2Headings.map((h) => (
              <a
                key={h.id}
                href={`#${h.id}`}
                className="rounded-md border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-sky-500/50 hover:text-sky-200"
              >
                {h.text}
              </a>
            ))}
          </div>
        </nav>
      )}

      {glossaryCount > 0 && h2Headings.length < 2 && (
        <div className="flex items-center justify-between rounded-lg border border-sky-500/25 bg-sky-950/20 px-3.5 py-2 text-[11px] text-sky-200">
          <span className="inline-flex items-center gap-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
            小白友好提示：正文带蓝色虚线的专业术语（共 {glossaryCount} 个）点击即可看大白话解释与 C# 类比
          </span>
          <Link href="/glossary" className="shrink-0 text-sky-300 hover:underline">
            完整术语词典 →
          </Link>
        </div>
      )}

      <article
        ref={articleRef}
        className="prose max-w-none rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-slate-200"
        dangerouslySetInnerHTML={{ __html: html }}
      />

      {activeEntry && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-modal="false"
          aria-label={`专业术语通俗解释：${activeEntry.term}`}
          className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-md rounded-2xl border border-sky-500/50 bg-slate-950/95 p-4 text-xs shadow-2xl backdrop-blur sm:left-auto sm:mx-0"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                <Lightbulb className="h-3 w-3" />
                小白说人话 · Stage {activeEntry.stage} 核心词
              </span>
              <h3 className="mt-1.5 text-sm font-bold text-slate-50">{activeEntry.term}</h3>
            </div>
            <button
              type="button"
              onClick={() => setActiveTermId(null)}
              aria-label="关闭术语解释"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5 leading-relaxed">
            <div className="rounded-lg border border-sky-500/30 bg-sky-950/30 p-2.5 text-slate-100">
              <div className="mb-0.5 font-semibold text-sky-300">大白话怎么理解：</div>
              <p>
                <InlineCodeText text={activeEntry.plainExplain} />
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 text-slate-200">
              <div className="mb-0.5 inline-flex items-center gap-1 font-semibold text-violet-300">
                <Code2 className="h-3.5 w-3.5" />
                C# / .NET 工程师一秒类比：
              </div>
              <p>
                <InlineCodeText text={activeEntry.csharpAnalogy} />
              </p>
            </div>
            <div className="rounded-lg border border-amber-500/25 bg-amber-950/20 p-2.5 text-amber-100">
              <div className="mb-0.5 inline-flex items-center gap-1 font-semibold text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                实战避坑提醒：
              </div>
              <p>
                <InlineCodeText text={activeEntry.pitfall} />
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-2.5 text-[11px]">
            <Link
              href={activeEntry.chapterHref}
              onClick={() => setActiveTermId(null)}
              className="inline-flex items-center gap-1 font-medium text-sky-300 hover:text-sky-200"
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              精讲章节：{activeEntry.chapterLabel}
            </Link>
            <Link
              href={`/glossary#${activeEntry.id}`}
              onClick={() => setActiveTermId(null)}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-sky-300"
            >
              完整词典
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
