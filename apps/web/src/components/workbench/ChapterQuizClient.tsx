'use client';

import { useEffect, useState } from 'react';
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
  const [previousAttempt, setPreviousAttempt] = useState<{ score: number; answers: number[] } | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const rec = await getAgentCraftDb().quizAttempts.get(quizId);
        if (active && rec) {
          setPreviousAttempt({ score: rec.score, answers: rec.answers });
        }
      } catch {
        // ignore if IndexedDB unavailable
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [quizId]);

  const handleComplete = async (res: { quizId: string; score: number; answers: number[] }) => {
    setPreviousAttempt({ score: res.score, answers: res.answers });
    try {
      const db = getAgentCraftDb();
      await db.quizAttempts.put({
        quizId: res.quizId,
        score: res.score,
        answers: res.answers,
        completedAt: new Date().toISOString(),
      });
      notifyProgressUpdated();
    } catch {
      // stay graceful if IndexedDB is blocked or quota-exceeded
    }
  };

  return (
    <QuizCard
      quizId={quizId}
      questions={questions}
      initialAttempt={previousAttempt}
      onComplete={(r) => void handleComplete(r)}
    />
  );
}
