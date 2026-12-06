'use client';

import { getAgentCraftDb } from '@/store/db';
import { notifyProgressUpdated } from './InteractiveSidebar';
import { QuizCard, type QuizQuestionView } from './QuizCard';

export function ChapterQuizClient({
  quizId,
  questions,
}: {
  quizId: string;
  questions: QuizQuestionView[];
}) {
  const handleComplete = async (res: { quizId: string; score: number; answers: number[] }) => {
    const db = getAgentCraftDb();
    await db.quizAttempts.put({
      quizId: res.quizId,
      score: res.score,
      answers: res.answers,
      completedAt: new Date().toISOString(),
    });
    notifyProgressUpdated();
  };

  return <QuizCard quizId={quizId} questions={questions} onComplete={(r) => void handleComplete(r)} />;
}
