import { cases, chapters, glossary } from '#site/content';
import type { Metadata } from 'next';
import { MapHubClient } from '@/components/map/MapHubClient';

export const metadata: Metadata = {
  title: '知识星云图谱 & 逐行代码 X 光解剖',
  description: '上帝视角串联 31 章依赖脉络、60 词大白话术语与 45 例生产事故，并支持点击任意核心代码行查看生活比喻、C# 对照与删行事故后果。',
};

export default function MapPage() {
  const sortedChapters = [...chapters]
    .sort((a, b) => a.stage - b.stage || a.order - b.order)
    .map((c) => ({
      id: c.id,
      stage: c.stage,
      order: c.order,
      title: c.title,
      href: `/learn/${c.stageSlug}/${c.id}`,
      masteryLevel: c.masteryLevel,
      prerequisites: c.prerequisites,
      caseIds: c.caseIds,
      quizId: c.quizId,
    }));

  const glossaryRefs = (glossary[0]?.terms ?? []).map((t) => ({
    id: t.id,
    term: t.term,
    chapterId: t.chapterId,
  }));

  const caseRefs = cases.map((c) => ({
    id: c.id,
    title: c.title,
    stage: c.stage,
  }));

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <header>
        <span className="rounded-full bg-amber-500/15 px-3 py-1 font-mono text-xs text-amber-300">
          AGENTCRAFT 5.0 · KNOWLEDGE CONSTELLATION & CODE X-RAY
        </span>
        <h1 className="mt-2 text-2xl font-bold text-slate-50">
          AI Agent 全景知识星云图谱 & 小白逐行代码解剖台
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          彻底告别“学了后面忘了前面怎么串联”：一张星云图看清 31 章前置依赖、术语与生产案例脉络，并在逐行手术台上 3 秒吃透核心生产代码。
        </p>
      </header>

      <MapHubClient chapters={sortedChapters} glossaryRefs={glossaryRefs} caseRefs={caseRefs} />
    </main>
  );
}
