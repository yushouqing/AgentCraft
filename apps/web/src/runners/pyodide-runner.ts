import type { AgentTraceEvent, LabExecutionRunner, LabRunRequest } from '@/lib/types/runner';

export interface WorkerLike {
  onmessage: ((ev: { data: unknown }) => void) | null;
  onerror: ((ev: { message?: string }) => void) | null;
  postMessage(message: unknown): void;
  terminate(): void;
}

export type WorkerFactory = () => WorkerLike;

const DEFAULT_TIMEOUT_MS = 15_000;

function defaultWorkerFactory(): WorkerLike {
  return new Worker(new URL('../workers/pyodide.worker.ts', import.meta.url), {
    type: 'module',
  }) as unknown as WorkerLike;
}

export class PyodideWorkerRunner implements LabExecutionRunner {
  readonly mode = 'pyodide' as const;
  private readonly workerFactory: WorkerFactory;
  private worker: WorkerLike | null = null;
  private activeTimer: ReturnType<typeof setTimeout> | null = null;
  private activeFinish: (() => void) | null = null;
  private activeRunId: string | null = null;

  constructor(workerFactory: WorkerFactory = defaultWorkerFactory) {
    this.workerFactory = workerFactory;
  }

  async isAvailable(): Promise<boolean> {
    return typeof Worker !== 'undefined' || this.workerFactory !== defaultWorkerFactory;
  }

  private killWorker(): void {
    if (this.activeTimer) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    if (this.worker) {
      this.worker.onmessage = null;
      this.worker.onerror = null;
      this.worker.terminate();
      this.worker = null;
    }
  }

  async abortIfRunning(runId: string): Promise<void> {
    if (!this.activeFinish) return;
    if (runId && this.activeRunId && this.activeRunId !== runId) return;
    await this.abort(runId);
  }

  async abort(_runId: string): Promise<void> {
    this.killWorker();
    this.activeRunId = null;
    if (this.activeFinish) {
      const done = this.activeFinish;
      this.activeFinish = null;
      done();
    }
  }

  async run(req: LabRunRequest, onEvent: (e: AgentTraceEvent) => void): Promise<void> {
    if (this.activeFinish) {
      await this.abort(req.labId);
    }

    const normalizedReq: LabRunRequest = {
      ...req,
      pyodideBackend: req.pyodideBackend ?? 'simulator',
      timeoutMs: req.timeoutMs > 0 ? req.timeoutMs : DEFAULT_TIMEOUT_MS,
    };

    if (!this.worker) {
      this.worker = this.workerFactory();
    }
    const worker = this.worker;

    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        if (this.activeTimer) {
          clearTimeout(this.activeTimer);
          this.activeTimer = null;
        }
        if (this.worker === worker) {
          worker.onmessage = null;
          worker.onerror = null;
        }
        if (this.activeFinish === finish) {
          this.activeFinish = null;
          this.activeRunId = null;
        }
        resolve();
      };

      this.activeFinish = finish;
      this.activeRunId = normalizedReq.labId;

      this.activeTimer = setTimeout(() => {
        this.killWorker();
        onEvent({
          eventId: `py-timeout-${Date.now()}`,
          timestampMs: Date.now(),
          kind: 'run_complete',
          payload: {
            ok: false,
            error: `Execution timeout after ${normalizedReq.timeoutMs}ms (worker terminated and will respawn cleanly on next run).`,
          },
        });
        finish();
      }, normalizedReq.timeoutMs);

      worker.onmessage = (ev: { data: unknown }) => {
        const msg = ev.data as { type?: string; event?: AgentTraceEvent } | null;
        if (msg?.type !== 'event' || !msg.event) return;
        onEvent(msg.event);
        if (msg.event.kind === 'run_complete') {
          finish();
        }
      };

      worker.onerror = (err) => {
        this.killWorker();
        onEvent({
          eventId: `py-err-${Date.now()}`,
          timestampMs: Date.now(),
          kind: 'run_complete',
          payload: {
            ok: false,
            error: err?.message || 'Unexpected Pyodide worker error.',
          },
        });
        finish();
      };

      worker.postMessage({ type: 'run', request: normalizedReq });
    });
  }
}

let sharedPyodideRunner: PyodideWorkerRunner | null = null;

/**
 * Module-level singleton runner so switching between chapters reuses the warm 20MB Pyodide WASM worker
 * instead of terminating and cold-starting it on every navigation.
 */
export function getSharedPyodideRunner(): PyodideWorkerRunner {
  if (!sharedPyodideRunner) {
    sharedPyodideRunner = new PyodideWorkerRunner();
  }
  return sharedPyodideRunner;
}
