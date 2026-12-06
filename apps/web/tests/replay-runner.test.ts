import { describe, expect, it } from 'vitest';
import { ReplayRunner } from '../src/runners/replay-runner';
import type { AgentTraceEvent } from '../src/lib/types/runner';

describe('ReplayRunner', () => {
  it('streams fixture events in order and terminates with run_complete', async () => {
    const fixture: AgentTraceEvent[] = [
      { eventId: '1', timestampMs: 10, kind: 'llm_request', payload: { turn: 1 } },
      { eventId: '2', timestampMs: 20, kind: 'assertion_result', payload: { name: 'ok', passed: true } },
      { eventId: '3', timestampMs: 30, kind: 'run_complete', payload: { ok: true } },
    ];
    const runner = new ReplayRunner(async () => fixture, 0);
    const seen: string[] = [];
    await runner.run(
      { labId: 'lab-00-03', files: {}, entryPoint: 'main.py', mode: 'replay', timeoutMs: 5000 },
      (e) => seen.push(e.kind)
    );
    expect(seen).toEqual(['llm_request', 'assertion_result', 'run_complete']);
  });

  it('stops emitting remaining events when abort() is called mid-playback', async () => {
    const fixture: AgentTraceEvent[] = Array.from({ length: 10 }, (_, i) => ({
      eventId: String(i),
      timestampMs: i * 10,
      kind: 'stdout',
      payload: { text: String(i) },
    }));
    const runner = new ReplayRunner(async () => fixture, 25);
    const seen: string[] = [];
    await runner.run(
      { labId: 'lab-00-03', files: {}, entryPoint: 'main.py', mode: 'replay', timeoutMs: 5000 },
      (e) => {
        seen.push(e.eventId);
        if (seen.length === 2) void runner.abort('lab-00-03');
      }
    );
    expect(seen.length).toBeLessThan(10);
  });

  it('does not interleave aborted run events into a rapid subsequent restart of the same lab', async () => {
    let loadCount = 0;
    const runner = new ReplayRunner(async () => {
      const runTag = ++loadCount;
      return Array.from({ length: 5 }, (_, i) => ({
        eventId: `r${runTag}-${i}`,
        timestampMs: i * 10,
        kind: i === 4 ? 'run_complete' : 'stdout',
        payload: { runTag, i, ok: true },
      }));
    }, 30);

    const run1Events: string[] = [];
    const run2Events: string[] = [];

    const p1 = runner.run(
      { labId: 'lab-00-03', files: {}, entryPoint: 'main.py', mode: 'replay', timeoutMs: 5000 },
      (e) => run1Events.push(e.eventId)
    );
    await new Promise((r) => setTimeout(r, 10));
    await runner.abort('lab-00-03');
    const p2 = runner.run(
      { labId: 'lab-00-03', files: {}, entryPoint: 'main.py', mode: 'replay', timeoutMs: 5000 },
      (e) => run2Events.push(e.eventId)
    );
    await Promise.all([p1, p2]);

    expect(run1Events.length).toBeLessThan(5);
    expect(run2Events).toEqual(['r2-0', 'r2-1', 'r2-2', 'r2-3', 'r2-4']);
  });
});
