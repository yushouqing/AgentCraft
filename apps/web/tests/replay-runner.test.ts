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
});
