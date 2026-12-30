import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LabPanel } from '@/components/workbench/LabPanel';
import { buildSocraticDiagnosis } from '@/lib/lab/socratic-hint';
import { PyodideWorkerRunner, type WorkerLike } from '@/runners/pyodide-runner';
import { createByokKeyStore } from '@/store/key-store';
import type { AgentTraceEvent, LabExecutionRunner } from '@/lib/types/runner';

describe('Pyodide static worker fallback & BYOK Lab click stability', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('ships valid, unmangled static ES Module and Classic Pyodide workers under public/workers', () => {
    const modPath = path.resolve(process.cwd(), 'public/workers/pyodide-worker.js');
    const classicPath = path.resolve(process.cwd(), 'public/workers/pyodide-classic-worker.js');
    const modCode = fs.readFileSync(modPath, 'utf8');
    const classicCode = fs.readFileSync(classicPath, 'utf8');

    expect(modCode).not.toContain('_N_E');
    expect(classicCode).not.toContain('_N_E');
    expect(modCode).toContain('pyodide.mjs');
    expect(classicCode).toContain('importScripts');

    // Verify classic worker parses cleanly as strict JS
    expect(() => new vm.Script(`"use strict";\n${classicCode}`)).not.toThrow();
  });

  it('automatically falls back to the classic worker when the module worker fails with an empty error event', async () => {
    let primaryTerminated = false;
    let fallbackCalled = false;

    const brokenPrimary = (): WorkerLike => {
      const worker: WorkerLike = {
        onmessage: null,
        onerror: null,
        postMessage() {
          queueMicrotask(() => {
            // Simulates Chromium/Firefox opaque module-worker startup failure
            worker.onerror?.({});
          });
        },
        terminate() {
          primaryTerminated = true;
        },
      };
      return worker;
    };

    const healthyFallback = (): WorkerLike => {
      fallbackCalled = true;
      const worker: WorkerLike = {
        onmessage: null,
        onerror: null,
        postMessage() {
          queueMicrotask(() => {
            worker.onmessage?.({
              data: {
                type: 'event',
                event: {
                  eventId: 'fb-1',
                  timestampMs: 1,
                  kind: 'run_complete',
                  payload: { ok: true },
                },
              },
            });
          });
        },
        terminate: vi.fn(),
      };
      return worker;
    };

    const runner = new PyodideWorkerRunner(brokenPrimary, healthyFallback);
    const events: AgentTraceEvent[] = [];
    await runner.run(
      {
        labId: 'lab-00-02',
        files: { 'main.py': 'print(1)' },
        entryPoint: 'main.py',
        mode: 'pyodide',
        timeoutMs: 2000,
      },
      (ev) => events.push(ev)
    );

    expect(primaryTerminated).toBe(true);
    expect(fallbackCalled).toBe(true);
    expect(events.at(-1)?.payload.ok).toBe(true);
  });

  it('keeps byokKeyStore completely crash-free even when browser storage throws SecurityError/QuotaExceededError', () => {
    const throwingStore = {
      getItem: () => {
        throw new Error('SecurityError: storage blocked');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    const store = createByokKeyStore(throwingStore, throwingStore);
    expect(() => store.saveKey('openai', 'sk-test', true)).not.toThrow();
    expect(() => store.saveProfile({ provider: 'openai', model: 'gpt-4o-mini' }, true)).not.toThrow();
    expect(store.getKey('openai')).toBeNull();
    expect(store.getProfile()).toBeNull();
    expect(store.isPersistedLocally('openai')).toBe(false);
    expect(() => store.clearAll()).not.toThrow();
  });

  it('opens BYOK Key dialog cleanly in LabPanel and shows runtime guidance on Pyodide worker error', async () => {
    const failingRunner: LabExecutionRunner = {
      mode: 'pyodide',
      isAvailable: async () => true,
      abort: async () => undefined,
      run: async (_req, onEvent) => {
        onEvent({
          eventId: 'err-1',
          timestampMs: 1,
          kind: 'run_complete',
          payload: {
            ok: false,
            error: 'Pyodide 浏览器 Python 工作线程初始化失败',
          },
        });
      },
    };

    const replayRunner: LabExecutionRunner = {
      mode: 'replay',
      isAvailable: async () => true,
      abort: async () => undefined,
      run: async (_req, onEvent) => {
        onEvent({
          eventId: 'rep-1',
          timestampMs: 2,
          kind: 'run_complete',
          payload: { ok: true },
        });
      },
    };

    render(
      <LabPanel
        labId="lab-00-02"
        starterCode="print('ok')"
        pyodideRunner={failingRunner}
        replayRunner={replayRunner}
      />
    );

    // Clicking Key button opens BYOK dialog immediately (no dynamic-chunk failure)
    fireEvent.click(screen.getByRole('button', { name: '配置 BYOK API Key' }));
    expect(screen.getByText('BYOK 真实模型设置（仅客户端保存）')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByText('BYOK 真实模型设置（仅客户端保存）')).not.toBeInTheDocument();

    // Clicking 零Key模拟 with worker error shows friendly runtime diagnosis & replay CTA
    fireEvent.click(screen.getByRole('button', { name: /零Key模拟/ }));
    expect(
      await screen.findByText(/这是浏览器运行时或网络环境提示（并非你的 Python 代码写错）/)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /改用零等待「只读回放」/ })).toBeInTheDocument();

    // Diagnosis helper also recognizes worker errors explicitly
    const diag = buildSocraticDiagnosis({
      code: 'print(1)',
      hasChallenge: false,
      events: [
        {
          eventId: 'd-1',
          timestampMs: 1,
          kind: 'run_complete',
          payload: { ok: false, error: 'Unexpected Pyodide worker error.' },
        },
      ],
    });
    expect(diag?.headline).toContain('浏览器运行时或网络环境提示');
  });
});
