import { chapters, glossary } from '#site/content';
import { Lightbulb } from 'lucide-react';
import type { Metadata } from 'next';
import { GlossaryExplorer, type GlossaryItemView } from '@/components/glossary/GlossaryExplorer';

export const metadata: Metadata = {
  title: 'AI Agent 专业术语大白话词典',
  description: '用零门槛大白话 + C#/.NET 类比 + 生产避坑提醒，拆解 55+ 个 AI Agent 核心专业术语。',
};

export default function GlossaryPage() {
  const bundle = glossary[0];
  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  const items: GlossaryItemView[] = (bundle?.terms ?? []).map((t) => {
    const ch = chapterById.get(t.chapterId);
    return {
      id: t.id,
      term: t.term,
      aliases: t.aliases,
      stage: t.stage,
      chapterHref: ch ? `/learn/${ch.stageSlug}/${ch.id}` : '/learn/stage-00/ch-00-01',
      chapterLabel: ch ? `Ch ${ch.stage}.${ch.order} · ${ch.title}` : 'Stage 0 课程',
      plainExplain: t.plainExplain,
      csharpAnalogy: t.csharpAnalogy,
      pitfall: t.pitfall,
    };
  });

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
          <Lightbulb className="h-3.5 w-3.5" />
          专业不降级 · 解释说人话 · 小白零劝退护航
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-50">
          AI Agent 核心专业术语大白话词典（{items.length} 词）
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
          所有课程正文里带蓝色虚线的专业术语都可以随时点击查看这里的大白话解释。无论你是 0 基础小白还是资深 C# 架构师，遇到陌生缩写一秒看懂。
        </p>
      </header>

      <GlossaryExplorer items={items} />
    </main>
  );
}
