import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CSharpAnalogyCard } from '../src/components/workbench/CSharpAnalogyCard';
import { ExtensionHub } from '../src/components/workbench/ExtensionHub';
import { LabPanel } from '../src/components/workbench/LabPanel';
import { MaturityBadge } from '../src/components/workbench/MaturityBadge';
import type { LabExecutionRunner } from '../src/lib/types/runner';

vi.mock('@uiw/react-codemirror', () => ({
  default: ({ value, onChange }: { value: string; onChange?: (v: string) => void }) => (
    <textarea
      aria-label="Python 代码编辑器"
      value={value}
      onChange={(e) => onChange?.(e.target.value)}
    />
  ),
}));

describe('Workbench components', () => {
  it('renders production vs frontier maturity badges clearly', () => {
    render(
      <>
        <MaturityBadge maturity="production" />
        <MaturityBadge maturity="frontier" />
      </>
    );
    expect(screen.getByText(/稳态生产规范/)).toBeInTheDocument();
    expect(screen.getByText(/前沿研究探索/)).toBeInTheDocument();
  });

  it('toggles collapsible C# engineer cognitive bridge analogies', () => {
    render(
      <CSharpAnalogyCard
        items={[
          {
            agentConcept: 'Harness 外壳',
            csharpEquivalent: 'ASP.NET Core Middleware + Polly',
            explanation: '确定性代码守住底线',
          },
        ]}
      />
    );
    expect(screen.getByText(/ASP\.NET Core Middleware/)).toBeInTheDocument();
  });

  it('switches progressive L1 -> L2 -> L3 knowledge extension tabs', () => {
    render(
      <ExtensionHub
        l1={[{ id: '1', title: 'Token 直觉', summary: 'L1 body', maturity: 'production', readingMinutes: 4 }]}
        l2={[{ id: '2', title: '模型选型', summary: 'L2 body', maturity: 'production', readingMinutes: 8 }]}
        l3={[{ id: '3', title: 'Bitter Lesson', summary: 'L3 body', maturity: 'frontier', readingMinutes: 6 }]}
      />
    );
    expect(screen.getByText('Token 直觉')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /L3/ }));
    expect(screen.getByText('Bitter Lesson')).toBeInTheDocument();
  });

  it('runs zero-Key simulator mode in LabPanel and displays assertion pass result', async () => {
    const fakePyodide: LabExecutionRunner = {
      mode: 'pyodide',
      isAvailable: async () => true,
      abort: async () => {},
      run: async (_req, onEvent) => {
        onEvent({
          eventId: '1',
          timestampMs: 1,
          kind: 'assertion_result',
          payload: { name: 'react_loop_passes', passed: true, message: 'OK' },
        });
        onEvent({
          eventId: '2',
          timestampMs: 2,
          kind: 'run_complete',
          payload: { ok: true, summary: { passed: 1, total: 1 } },
        });
      },
    };
    const fakeReplay: LabExecutionRunner = { ...fakePyodide, mode: 'replay' };
    const onPass = vi.fn();

    render(
      <LabPanel
        labId="lab-00-03"
        starterCode="print('hi')"
        pyodideRunner={fakePyodide}
        replayRunner={fakeReplay}
        onPass={onPass}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /零Key模拟/ }));
    await waitFor(() => expect(screen.getByText('react_loop_passes')).toBeInTheDocument());
    expect(onPass).toHaveBeenCalledWith(
      expect.objectContaining({ passed: 1, total: 1, mode: 'simulator', code: "print('hi')" })
    );

    const editor = screen.getByLabelText('Python 代码编辑器');
    fireEvent.change(editor, { target: { value: "print('edited by learner')" } });
    fireEvent.click(screen.getByRole('button', { name: /零Key模拟/ }));
    await waitFor(() =>
      expect(onPass).toHaveBeenLastCalledWith(
        expect.objectContaining({ code: "print('edited by learner')" })
      )
    );
  });

  it('does not invoke onPass mastery callback on read-only replay runs', async () => {
    const fakeReplay: LabExecutionRunner = {
      mode: 'replay',
      isAvailable: async () => true,
      abort: async () => {},
      run: async (_req, onEvent) => {
        onEvent({ eventId: '1', timestampMs: 1, kind: 'assertion_result', payload: { name: 'a', passed: true, message: 'OK' } });
        onEvent({ eventId: '2', timestampMs: 2, kind: 'run_complete', payload: { ok: true } });
      },
    };
    const onPass = vi.fn();
    render(
      <LabPanel
        labId="lab-00-03"
        starterCode="print('hi')"
        pyodideRunner={{ ...fakeReplay, mode: 'pyodide' }}
        replayRunner={fakeReplay}
        onPass={onPass}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /只读回放/ }));
    await waitFor(() => expect(screen.getByText('PASS')).toBeInTheDocument());
    expect(onPass).not.toHaveBeenCalled();
  });

  it('aborts runners on unmount and resets running state if runner.run throws', async () => {
    const abortPy = vi.fn(async () => {});
    const abortRep = vi.fn(async () => {});
    const throwingRunner: LabExecutionRunner = {
      mode: 'pyodide',
      isAvailable: async () => true,
      abort: abortPy,
      run: async () => {
        throw new Error('boom');
      },
    };
    const { unmount } = render(
      <LabPanel
        labId="lab-00-03"
        starterCode="print('hi')"
        pyodideRunner={throwingRunner}
        replayRunner={{ ...throwingRunner, mode: 'replay', abort: abortRep }}
      />
    );

    const runBtn = screen.getByRole('button', { name: /零Key模拟/ });
    fireEvent.click(runBtn);
    await waitFor(() => expect(runBtn).not.toBeDisabled());
    unmount();
    expect(abortPy).toHaveBeenCalledWith('lab-00-03');
    expect(abortRep).toHaveBeenCalledWith('lab-00-03');
  });
});
