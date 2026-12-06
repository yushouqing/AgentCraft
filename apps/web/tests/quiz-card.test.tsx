import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { QuizCard } from '../src/components/workbench/QuizCard';

describe('QuizCard', () => {
  it('evaluates answers, computes score 0..100, reveals explanation, and invokes onComplete', () => {
    const onComplete = vi.fn();
    render(
      <QuizCard
        quizId="quiz-00-01"
        questions={[
          {
            id: 'q1',
            prompt: '哪一项属于确定性守底线？',
            options: ['让 LLM 心算退款', '服务端代码直查数据库真值'],
            correctIndex: 1,
            explanation: '资金真值必须由服务端确定性代码核验。',
          },
        ]}
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByLabelText(/服务端代码直查数据库真值/));
    fireEvent.click(screen.getByRole('button', { name: /提交自测/ }));

    expect(screen.getByText(/100 分/)).toBeInTheDocument();
    expect(screen.getByText(/资金真值必须由服务端确定性代码核验/)).toBeInTheDocument();
    expect(onComplete).toHaveBeenCalledWith({ quizId: 'quiz-00-01', score: 100, answers: [1] });
  });
});
