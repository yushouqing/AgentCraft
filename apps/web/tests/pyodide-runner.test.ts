import { describe, expect, it, vi } from 'vitest';
import { PyodideWorkerRunner, type WorkerLike } from '../src/runners/pyodide-runner';
import type { AgentTraceEvent } from '../src/lib/types/runner';

function createHangingThenHealthyWorkerFactory() {
  let count = 0;
  const terminated: number[] = [];
  const posted: Array<{ workerId: number; msg: unknown }> = [];

  const factory = (): WorkerLike => {
    const id = ++count;
    let onmessage: ((ev: { data: unknown }) => void) | null = null;
    return {
      set onmessage(fn) {
        onmessage = fn;
      },
      get onmessage() {
        return onmessage;
      },
      onerror: null,
      postMessage(msg: unknown) {
        posted.push({ workerId: id, msg });
        const data = msg as { type?: string };
        if (data.type === 'run' && id === 1) {
          // Simulates `while True: pass` — never replies
          return;
        }
        if (data.type === 'run' && id === 2) {
          queueMicrotask(() => {
            onmessage?.({
              data: {
                type: 'event',
                event: {
                  eventId: 'e1',
                  timestampMs: 1,
                  kind: 'stdout',
                  payload: { text: 'recovered' },
                },
              },
            });
            onmessage?.({
              data: {
                type: 'event',
                event: {
                  eventId: 'e2',
                  timestampMs: 2,
                  kind: 'run_complete',
                  payload: { ok: true },
                },
              },
            });
          });
        }
      },
      terminate: vi.fn(() => {
        terminated.push(id);
      }),
    };
  };
  return { factory, terminated, posted };
}

describe('PyodideWorkerRunner', () => {
  it('terminates hung worker at timeoutMs, emits timeout error event, and succeeds on next run with fresh worker', async () => {
    const { factory, terminated, posted } = createHangingThenHealthyWorkerFactory();
    const runner = new PyodideWorkerRunner(factory);
    const events1: AgentTraceEvent[] = [];

    await runner.run(
      {
        labId: 'lab-00-03',
        files: { 'main.py': 'while True: pass' },
        entryPoint: 'main.py',
        mode: 'pyodide',
        timeoutMs: 40,
      },
      (e) => events1.push(e)
    );

    expect(terminated).toEqual([1]);
    expect(events1.at(-1)?.kind).toBe('run_complete');
    expect(events1.at(-1)?.payload.ok).toBe(false);
    expect(String(events1.at(-1)?.payload.error).toLowerCase()).toContain('timeout');

    const events2: AgentTraceEvent[] = [];
    await runner.run(
      {
        labId: 'lab-00-03',
        files: { 'main.py': 'print("recovered")' },
        entryPoint: 'main.py',
        mode: 'pyodide',
        timeoutMs: 500,
      },
      (e) => events2.push(e)
    );

    expect(events2.some((e) => e.kind === 'stdout' && e.payload.text === 'recovered')).toBe(true);
    expect(events2.at(-1)?.payload.ok).toBe(true);
    expect((posted[1].msg as { request: { pyodideBackend: string } }).request.pyodideBackend).toBe('simulator');
  });

  it('aborts an overlapping prior run cleanly without leaving dangling handlers', async () => {
    const { factory, terminated } = createHangingThenHealthyWorkerFactory();
    const runner = new PyodideWorkerRunner(factory);
    const events1: AgentTraceEvent[] = [];
    const events2: AgentTraceEvent[] = [];

    const p1 = runner.run(
      { labId: 'lab-00-03', files: { 'main.py': 'while True: pass' }, entryPoint: 'main.py', mode: 'pyodide', timeoutMs: 5000 },
      (e) => events1.push(e)
    );
    const p2 = runner.run(
      { labId: 'lab-00-03', files: { 'main.py': 'print("recovered")' }, entryPoint: 'main.py', mode: 'pyodide', timeoutMs: 5000 },
      (e) => events2.push(e)
    );

    await Promise.all([p1, p2]);
    expect(terminated).toEqual([1]);
    expect(events2.at(-1)?.payload.ok).toBe(true);
  });
});
