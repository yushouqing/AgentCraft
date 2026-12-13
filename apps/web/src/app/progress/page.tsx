import { chapters, glossary, quizzes } from '#site/content';
import type { Metadata } from 'next';
import {
  ProgressDashboard,
  type ProgressChapterMeta,
  type ProgressQuizMeta,
} from '@/components/progress/ProgressDashboard';
import type { GlossarySeedCard } from '@/components/progress/Sm2ReviewQueue';

export const metadata: Metadata = {
  title: '7 维专家能力雷达、SM-2 复习与专家档案',
  description: '追踪 Stage 0–6 章节掌握度、实验室独立通关率、SM-2 科学间隔复习队列、错题本、本地笔记与专家能力档案导出。',
};

export default function ProgressPage() {
  const sortedChapters = [...chapters].sort((a, b) => a.stage - b.stage || a.order - b.order);
  const chapterById = new Map(sortedChapters.map((c) => [c.id, c]));

  const chapterMetas: ProgressChapterMeta[] = sortedChapters.map((ch) => ({
    id: ch.id,
    stage: ch.stage,
    order: ch.order,
    title: ch.title,
    href: `/learn/${ch.stageSlug}/${ch.id}`,
    quizId: ch.quizId,
  }));

  const quizMetas: ProgressQuizMeta[] = quizzes.map((q) => ({
    id: q.id,
    title: `Stage ${q.stage} 自测（${q.id}）`,
    questions: q.questions.map((item) => ({
      id: item.id,
      prompt: item.prompt,
      options: item.options,
      correctIndex: item.correctIndex,
      explanation: item.explanation,
    })),
  }));

  const glossarySeeds: GlossarySeedCard[] = (glossary[0]?.terms ?? []).map((t) => {
    const ch = chapterById.get(t.chapterId);
    return {
      id: t.id,
      term: t.term,
      stage: t.stage,
      plainExplain: t.plainExplain,
      csharpAnalogy: t.csharpAnalogy,
      chapterHref: ch ? `/learn/${ch.stageSlug}/${ch.id}` : '/learn/stage-00/ch-00-01',
    };
  });

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <ProgressDashboard
        chapters={chapterMetas}
        quizzes={quizMetas}
        glossarySeeds={glossarySeeds}
      />
    </main>
  );
}
