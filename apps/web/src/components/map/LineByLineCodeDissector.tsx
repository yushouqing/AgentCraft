'use client';

import { ArrowRight, Code2, Flame, Lightbulb, Repeat } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import { CODE_DISSECTIONS } from '@/lib/map/code-dissections';

export function LineByLineCodeDissector() {
  const [patternId, setPatternId] = useState(CODE_DISSECTIONS[0].id);
  const [selectedLineNo, setSelectedLineNo] = useState(1);

  const pattern = CODE_DISSECTIONS.find((p) => p.id === patternId) ?? CODE_DISSECTIONS[0];
  const activeLine = pattern.lines.find((l) => l.lineNo === selectedLineNo) ?? pattern.lines[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {CODE_DISSECTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPatternId(p.id);
                setSelectedLineNo(1);
              }}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                p.id === pattern.id
                  ? 'bg-sky-500 font-semibold text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Stage {p.stage} · {p.title}
            </button>
          ))}
        </div>
        <Link
          href={pattern.chapterHref}
          className="inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
        >
          完整章节：{pattern.chapterLabel}
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Clickable Line-by-Line Code */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-7">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
              <Code2 className="h-4 w-4" />
              点击任意一行代码，右侧 3 秒看透它在干嘛 + 删掉会出什么事故
            </span>
          </div>

          <div className="viz-dark-canvas space-y-1 rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs">
            {pattern.lines.map((ln) => {
              const selected = ln.lineNo === activeLine.lineNo;
              return (
                <button
                  key={ln.lineNo}
                  type="button"
                  onClick={() => setSelectedLineNo(ln.lineNo)}
                  className={`flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition ${
                    selected
                      ? 'bg-sky-500/25 ring-1 ring-sky-400 text-sky-100'
                      : 'text-slate-200 hover:bg-slate-800/80'
                  }`}
                >
                  <span className="w-5 shrink-0 select-none text-right text-slate-500">
                    {ln.lineNo}
                  </span>
                  <span className="whitespace-pre-wrap break-all">{ln.code}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: 3-Angle X-Ray Dissection Card */}
        <aside className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs lg:col-span-5">
          <div className="font-mono text-[11px] text-sky-300">
            正在解剖第 {activeLine.lineNo} 行 · {pattern.title}
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
              <Lightbulb className="h-4 w-4" />
              小白生活大白话（这行到底在干嘛？）
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-200">
              <InlineCodeText text={activeLine.plainMetaphor} />
            </p>
          </div>

          <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-3.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
              <Repeat className="h-4 w-4" />
              C# / .NET 9 工程师精准桥接
            </div>
            <p className="mt-1.5 leading-relaxed text-slate-200">
              <InlineCodeText text={activeLine.csharpBridge} />
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/35 bg-rose-950/25 p-3.5">
            <div className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
              <Flame className="h-4 w-4" />
              删掉这一行，上线 10 分钟内会出什么事故？
            </div>
            <p className="mt-1.5 leading-relaxed text-rose-100">
              <InlineCodeText text={activeLine.deleteDisaster} />
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
