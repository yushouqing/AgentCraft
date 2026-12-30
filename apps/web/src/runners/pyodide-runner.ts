import { withBasePath } from '@/lib/runtime/base-path';
import type { AgentTraceEvent, LabExecutionRunner, LabRunRequest } from '@/lib/types/runner';

export interface WorkerLike {
  onmessage: ((ev: { data: unknown }) => void) | null;
  onerror: ((ev: { message?: string; filename?: string; lineno?: number }) => void) | null;
  postMessage(message: unknown): void;
  terminate(): void;
}

export type WorkerFactory = () => WorkerLike;

const DEFAULT_TIMEOUT_MS = 15_000;

function createModuleWorker(): WorkerLike {
  return new Worker(withBasePath('/workers/pyodide-worker.js'), {
    type: 'module',
  }) as unknown as WorkerLike;
}

function createClassicWorker(): WorkerLike {
  return new Worker(withBasePath('/workers/pyodide-classic-worker.js')) as unknown as WorkerLike;
}

export class PyodideWorkerRunner implements LabExecutionRunner {
  readonly mode = 'pyodide' as const;
  private readonly workerFactory: WorkerFactory;
  private readonly fallbackWorkerFactory: WorkerFactory | null;
  private useFallbackWorker = false;
  private worker: WorkerLike | null = null;
  private activeTimer: ReturnType<typeof setTimeout> | null = null;
  private activeFinish: (() => void) | null = null;
  private activeRunId: string | null = null;

  constructor(
    workerFactory: WorkerFactory = createModuleWorker,
    fallbackWorkerFactory: WorkerFactory | null = workerFactory === createModuleWorker
      ? createClassicWorker
      : null
  ) {
    this.workerFactory = workerFactory;
    this.fallbackWorkerFactory = fallbackWorkerFactory;
  }

  async isAvailable(): Promise<boolean> {
    return typeof Worker !== 'undefined' || this.workerFactory !== createModuleWorker;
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

  private spawnWorker(): WorkerLike {
    const factory =
      this.useFallbackWorker && this.fallbackWorkerFactory
        ? this.fallbackWorkerFactory
        : this.workerFactory;
    return factory();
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

    const runOnce = (allowFallbackRetry: boolean): Promise<'ok' | 'retry_fallback'> => {
      try {
        if (!this.worker) {
          this.worker = this.spawnWorker();
        }
      } catch (err) {
        if (allowFallbackRetry && !this.useFallbackWorker && this.fallbackWorkerFactory) {
          this.useFallbackWorker = true;
          this.killWorker();
          return Promise.resolve('retry_fallback');
        }
        onEvent({
          eventId: `py-spawn-err-${Date.now()}`,
          timestampMs: Date.now(),
          kind: 'run_complete',
          payload: {
            ok: false,
            error: `无法启动浏览器 Python 运行时（${err instanceof Error ? err.message : String(err)}）。可点击「只读回放」立即体验。`,
          },
        });
        return Promise.resolve('ok');
      }

      const worker = this.worker;
      let receivedAnyEvent = false;

      return new Promise<'ok' | 'retry_fallback'>((resolve) => {
        let settled = false;
        const finish = (outcome: 'ok' | 'retry_fallback' = 'ok') => {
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
          if (this.activeFinish === finishDefault) {
            this.activeFinish = null;
            this.activeRunId = null;
          }
          resolve(outcome);
        };
        const finishDefault = () => finish('ok');

        this.activeFinish = finishDefault;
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
          finish('ok');
        }, normalizedReq.timeoutMs);

        worker.onmessage = (ev: { data: unknown }) => {
          const msg = ev.data as { type?: string; event?: AgentTraceEvent } | null;
          if (msg?.type !== 'event' || !msg.event) return;
          receivedAnyEvent = true;
          onEvent(msg.event);
          if (msg.event.kind === 'run_complete') {
            finish('ok');
          }
        };

        worker.onerror = (err) => {
          this.killWorker();
          if (
            allowFallbackRetry &&
            !receivedAnyEvent &&
            !this.useFallbackWorker &&
            this.fallbackWorkerFactory
          ) {
            this.useFallbackWorker = true;
            finish('retry_fallback');
            return;
          }
          const detail = [
            err?.message?.trim(),
            err?.filename ? `@ ${err.filename}:${err.lineno ?? 0}` : '',
          ]
            .filter(Boolean)
            .join(' ');
          onEvent({
            eventId: `py-err-${Date.now()}`,
            timestampMs: Date.now(),
            kind: 'run_complete',
            payload: {
              ok: false,
              error:
                detail ||
                'Pyodide 浏览器 Python 工作线程初始化失败（常见于弱网/防火墙阻断 CDN 或旧缓存）。请稍后重试，或点击下方「改用零等待只读回放」。',
            },
          });
          finish('ok');
        };

        try {
          worker.postMessage({
            type: 'run',
            request: normalizedReq,
            pyodideIndexUrl: process.env.NEXT_PUBLIC_PYODIDE_INDEX_URL || '',
          });
        } catch (err) {
          this.killWorker();
          onEvent({
            eventId: `py-post-err-${Date.now()}`,
            timestampMs: Date.now(),
            kind: 'run_complete',
            payload: {
              ok: false,
              error: `向 Python 工作线程发送代码失败：${err instanceof Error ? err.message : String(err)}`,
            },
          });
          finish('ok');
        }
      });
    };

    const firstOutcome = await runOnce(true);
    if (firstOutcome === 'retry_fallback') {
      await runOnce(false);
    }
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
