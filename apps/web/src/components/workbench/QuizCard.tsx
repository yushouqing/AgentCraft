'use client';

import { CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';

export interface QuizQuestionView {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function QuizCard({
  quizId,
  questions,
  initialAttempt,
  onComplete,
}: {
  quizId: string;
  questions: QuizQuestionView[];
  initialAttempt?: { score: number; answers: number[] };
  onComplete?: (result: { quizId: string; score: number; answers: number[] }) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const userInteractedRef = useRef(false);

  useEffect(() => {
    if (!initialAttempt || userInteractedRef.current) return;
    const hydrated: Record<string, number> = {};
    questions.forEach((q, idx) => {
      const val = initialAttempt.answers[idx];
      if (typeof val === 'number' && val >= 0 && val < q.options.length) {
        hydrated[q.id] = val;
      }
    });
    if (Object.keys(hydrated).length === questions.length) {
      setAnswers(hydrated);
      setSubmitted(true);
    }
  }, [initialAttempt, questions]);

  const allAnswered = questions.every((q) => typeof answers[q.id] === 'number');
  const correctCount = questions.filter((q) => answers[q.id] === q.correctIndex).length;
  const score = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  const handleSubmit = () => {
    userInteractedRef.current = true;
    setSubmitted(true);
    onComplete?.({
      quizId,
      score,
      answers: questions.map((q) => answers[q.id] ?? -1),
    });
  };

  const handleReset = () => {
    userInteractedRef.current = true;
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <div className="flex items-center justify-between">
        <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100">
          <HelpCircle className="h-4 w-4 text-sky-400" />
          架构师权衡自测（{questions.length} 题）
        </h2>
        {submitted && (
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
              score >= 80
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            得分：{score} 分（{correctCount}/{questions.length}）
          </span>
        )}
      </div>

      <div className="mt-4 space-y-5">
        {questions.map((q, qIdx) => {
          const picked = answers[q.id];
          const isCorrect = picked === q.correctIndex;
          return (
            <div key={q.id} className="space-y-2 text-xs">
              <p className="font-medium leading-relaxed text-slate-100">
                {qIdx + 1}. <InlineCodeText text={q.prompt} />
              </p>
              <div className="space-y-1.5">
                {q.options.map((opt, idx) => {
                  const chosen = picked === idx;
                  const isOptionRight = idx === q.correctIndex;
                  const optionStyle = submitted
                    ? isOptionRight
                      ? 'border-emerald-500/70 bg-emerald-950/30 text-emerald-100'
                      : chosen
                        ? 'border-rose-500/70 bg-rose-950/30 text-rose-100'
                        : 'border-slate-800/80 bg-slate-950/40 text-slate-400'
                    : chosen
                      ? 'border-sky-500/60 bg-sky-950/30 text-slate-100'
                      : 'border-slate-800 bg-slate-950/50 text-slate-300 hover:border-slate-700';
                  return (
                    <label
                      key={`${q.id}-${idx}`}
                      className={`flex items-start justify-between gap-2 rounded-md border px-3 py-2 transition ${
                        submitted ? 'cursor-default' : 'cursor-pointer'
                      } ${optionStyle}`}
                    >
                      <span className="flex items-start gap-2">
                        <input
                          type="radio"
                          name={q.id}
                          checked={chosen}
                          disabled={submitted}
                          onChange={() => {
                            userInteractedRef.current = true;
                            setAnswers((prev) => ({ ...prev, [q.id]: idx }));
                          }}
                          className="mt-0.5"
                        />
                        <span>
                          <InlineCodeText text={opt} />
                        </span>
                      </span>
                      {submitted && isOptionRight && (
                        <span className="shrink-0 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                          正确答案
                        </span>
                      )}
                      {submitted && chosen && !isOptionRight && (
                        <span className="shrink-0 rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-300">
                          你的选择
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>

              {submitted && (
                <div
                  className={`flex items-start gap-2 rounded-md border p-2.5 ${
                    isCorrect
                      ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
                      : 'border-rose-500/30 bg-rose-950/20 text-rose-200'
                  }`}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  <span>
                    <InlineCodeText text={q.explanation} />
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!submitted ? (
          <button
            type="button"
            disabled={!allAnswered}
            onClick={handleSubmit}
            className="rounded-md bg-sky-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
          >
            提交自测
          </button>
        ) : (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-950 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重新作答
          </button>
        )}
      </div>
    </section>
  );
}
