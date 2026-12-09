import { chapters, quizzes } from '#site/content';
import type { Metadata } from 'next';
import {
  ProgressDashboard,
  type ProgressChapterMeta,
  type ProgressQuizMeta,
} from '@/components/progress/ProgressDashboard';

export const metadata: Metadata = {
  title: '7 维专家能力雷达与错题复习',
  description: '追踪 Stage 0–6 章节掌握度、实验室独立通关率、自动错题本间隔复习、本地笔记与 JSON/Markdown 备份。',
};

export default function ProgressPage() {
  const chapterMetas: ProgressChapterMeta[] = [...chapters]
    .sort((a, b) => a.stage - b.stage || a.order - b.order)
    .map((ch) => ({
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

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <ProgressDashboard chapters={chapterMetas} quizzes={quizMetas} />
    </main>
  );
}
