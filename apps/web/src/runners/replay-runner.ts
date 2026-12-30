import { withBasePath } from '@/lib/runtime/base-path';
import type { AgentTraceEvent, LabExecutionRunner, LabRunRequest } from '@/lib/types/runner';

export type FixtureLoader = (labId: string) => Promise<AgentTraceEvent[]>;

async function defaultFixtureLoader(labId: string): Promise<AgentTraceEvent[]> {
  const res = await fetch(withBasePath(`/fixtures/${encodeURIComponent(labId)}-replay.json`));
  if (!res.ok) {
    throw new Error(`Failed to load replay fixture for ${labId} (HTTP ${res.status}).`);
  }
  return (await res.json()) as AgentTraceEvent[];
}

export class ReplayRunner implements LabExecutionRunner {
  readonly mode = 'replay' as const;
  private readonly fixtureLoader: FixtureLoader;
  private readonly stepDelayMs: number;
  private readonly activeTokens = new Map<string, { aborted: boolean }>();

  constructor(fixtureLoader: FixtureLoader = defaultFixtureLoader, stepDelayMs = 120) {
    this.fixtureLoader = fixtureLoader;
    this.stepDelayMs = stepDelayMs;
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  async abort(runId: string): Promise<void> {
    const token = this.activeTokens.get(runId);
    if (token) {
      token.aborted = true;
      this.activeTokens.delete(runId);
    }
  }

  async run(req: LabRunRequest, onEvent: (e: AgentTraceEvent) => void): Promise<void> {
    const prev = this.activeTokens.get(req.labId);
    if (prev) prev.aborted = true;

    const token = { aborted: false };
    this.activeTokens.set(req.labId, token);

    try {
      const events = await this.fixtureLoader(req.labId);
      for (const ev of events) {
        if (token.aborted) return;
        onEvent(ev);
        if (this.stepDelayMs > 0 && ev.kind !== 'run_complete') {
          await new Promise((resolve) => setTimeout(resolve, this.stepDelayMs));
        }
      }
    } catch (err) {
      if (token.aborted) return;
      onEvent({
        eventId: `replay-err-${Date.now()}`,
        timestampMs: Date.now(),
        kind: 'run_complete',
        payload: {
          ok: false,
          error: err instanceof Error ? err.message : 'Replay fixture playback failed',
        },
      });
    } finally {
      if (this.activeTokens.get(req.labId) === token) {
        this.activeTokens.delete(req.labId);
      }
    }
  }
}
