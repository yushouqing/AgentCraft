'use client';

import { Check, Code2, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { HighlightedBilingualPattern } from '@/lib/content/bilingual-patterns';

const PREF_LANG_KEY = 'agentcraft:ui:pref_lang';

export function BilingualPatternCard({ pattern }: { pattern: HighlightedBilingualPattern }) {
  const [lang, setLang] = useState<'python' | 'csharp'>('python');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(PREF_LANG_KEY);
      if (saved === 'csharp' || saved === 'python') {
        setLang(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const switchLang = (next: 'python' | 'csharp') => {
    setLang(next);
    try {
      window.localStorage.setItem(PREF_LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  const activeCode = lang === 'python' ? pattern.pythonCode : pattern.csharpCode;
  const activeHtml = lang === 'python' ? pattern.pythonHtml : pattern.csharpHtml;

  return (
    <section className="rounded-xl border border-violet-500/35 bg-slate-900/70 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 font-semibold text-violet-300">
            <Code2 className="h-4 w-4" />
            双栈代码直通车：{pattern.title}
          </span>
          <p className="mt-1 text-[11px] text-slate-400">{pattern.plainSummary}</p>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="tablist"
            aria-label="双栈语言切换"
            className="inline-flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-[11px]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={lang === 'python'}
              onClick={() => switchLang('python')}
              className={`rounded-md px-2.5 py-1 font-mono font-medium transition ${
                lang === 'python' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              Python 主流
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={lang === 'csharp'}
              onClick={() => switchLang('csharp')}
              className={`rounded-md px-2.5 py-1 font-mono font-medium transition ${
                lang === 'csharp' ? 'bg-violet-500 text-slate-950' : 'text-slate-300 hover:text-slate-100'
              }`}
            >
              C# (.NET 9)
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                void navigator.clipboard
                  .writeText(activeCode)
                  .then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  })
                  .catch(() => {});
              }
            }}
            aria-label="复制双栈示例代码"
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? '已复制' : '复制'}
          </button>
        </div>
      </div>

      <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
        <code dangerouslySetInnerHTML={{ __html: activeHtml }} />
      </pre>
    </section>
  );
}
