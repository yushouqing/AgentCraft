'use client';

import { ListTree } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { HeadingTocItem } from '@/lib/syntax/highlight';

export function ProseArticle({
  html,
  headings = [],
}: {
  html: string;
  headings?: HeadingTocItem[];
}) {
  const articleRef = useRef<HTMLElement | null>(null);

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
      const onClick = () => {
        const codeEl = pre.querySelector('code');
        const text = codeEl?.textContent ?? '';
        if (text && typeof navigator !== 'undefined' && navigator.clipboard) {
          void navigator.clipboard
            .writeText(text)
            .then(() => {
              btn.textContent = '已复制 ✓';
              if (resetTimer) clearTimeout(resetTimer);
              resetTimer = setTimeout(() => {
                btn.textContent = '复制';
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
        if (resetTimer) clearTimeout(resetTimer);
        btn.removeEventListener('click', onClick);
        btn.remove();
      });
    });

    return () => {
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
          <div className="mb-2 inline-flex items-center gap-1.5 font-semibold text-slate-300">
            <ListTree className="h-3.5 w-3.5 text-sky-400" />
            本章导览目录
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

      <article
        ref={articleRef}
        className="prose max-w-none rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-slate-200"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}
