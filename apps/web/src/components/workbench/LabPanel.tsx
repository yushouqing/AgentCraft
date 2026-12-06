'use client';

import { python } from '@codemirror/lang-python';
import CodeMirror from '@uiw/react-codemirror';
import { CheckCircle2, KeyRound, Play, RotateCcw, Square, XCircle, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AgentTraceEvent, LabExecutionRunner } from '@/lib/types/runner';
import { PyodideWorkerRunner } from '@/runners/pyodide-runner';
import { ReplayRunner } from '@/runners/replay-runner';
import { ByokSettingsDialog, type ByokSelection } from './ByokSettingsDialog';

interface LabPanelProps {
  labId: string;
  starterCode: string;
  pyodideRunner?: LabExecutionRunner;
  replayRunner?: LabExecutionRunner;
  onPass?: (summary: { passed: number; total: number; mode: 'simulator' | 'live'; code: string }) => void;
}

export function LabPanel({
  labId,
  starterCode,
  pyodideRunner,
  replayRunner,
  onPass,
}: LabPanelProps) {
  const [code, setCode] = useState(starterCode);
  const [events, setEvents] = useState<AgentTraceEvent[]>([]);
  const [running, setRunning] = useState(false);
  const [byokOpen, setByokOpen] = useState(false);
  const [byok, setByok] = useState<ByokSelection | null>(null);

  const runners = useMemo(
    () => ({
      pyodide: pyodideRunner ?? new PyodideWorkerRunner(),
      replay: replayRunner ?? new ReplayRunner(),
    }),
    [pyodideRunner, replayRunner]
  );

  const assertions = events.filter((e) => e.kind === 'assertion_result');
  const lastComplete = [...events].reverse().find((e) => e.kind === 'run_complete');

  const execute = async (kind: 'simulator' | 'live' | 'replay') => {
    if (kind === 'live' && !byok?.apiKey) {
      setByokOpen(true);
      return;
    }

    setEvents([]);
    setRunning(true);
    const collected: AgentTraceEvent[] = [];

    const runner = kind === 'replay' ? runners.replay : runners.pyodide;
    await runner.run(
      {
        labId,
        files: { 'main.py': code },
        entryPoint: 'main.py',
        mode: kind === 'replay' ? 'replay' : 'pyodide',
        pyodideBackend: kind === 'live' ? 'live' : 'simulator',
        llmConfig:
          kind === 'live' && byok
            ? { provider: byok.provider, model: byok.model, apiKey: byok.apiKey }
            : undefined,
        timeoutMs: 15_000,
      },
      (ev) => {
        collected.push(ev);
        setEvents([...collected]);
      }
    );

    setRunning(false);
    const assertionEvents = collected.filter((e) => e.kind === 'assertion_result');
    const passed = assertionEvents.filter((e) => Boolean(e.payload.passed)).length;
    const total = assertionEvents.length;
    const ok = Boolean(collected.at(-1)?.payload.ok);
    if (kind !== 'replay' && ok && total > 0 && passed === total) {
      onPass?.({ passed, total, mode: kind, code });
    }
  };

  const stopRun = async () => {
    await Promise.all([runners.pyodide.abort(labId), runners.replay.abort(labId)]);
    setRunning(false);
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-900/80">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-sky-300">{labId} / main.py</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={running}
            onClick={() => void execute('simulator')}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            零Key模拟
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => void execute('live')}
            className="inline-flex items-center gap-1 rounded-md bg-sky-500/20 px-2.5 py-1 text-xs font-medium text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30 disabled:opacity-50"
          >
            <Zap className="h-3.5 w-3.5" />
            真实模型
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => void execute('replay')}
            className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            只读回放
          </button>
          {running && (
            <button
              type="button"
              onClick={() => void stopRun()}
              className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
            >
              <Square className="h-3 w-3" />
              中止
            </button>
          )}
          <button
            type="button"
            onClick={() => setByokOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
            title="配置 BYOK API Key"
          >
            <KeyRound className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-h-[260px] flex-1 overflow-auto border-b border-slate-800 bg-slate-950 text-xs">
        <CodeMirror
          value={code}
          height="320px"
          theme="dark"
          extensions={[python()]}
          onChange={(val) => setCode(val)}
        />
      </div>

      <div className="max-h-72 overflow-auto p-3 text-xs">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-semibold text-slate-200">X 光运行轨迹 & 自动化断言</span>
          {lastComplete && (
            <span
              className={`rounded px-2 py-0.5 font-mono ${
                lastComplete.payload.ok
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {lastComplete.payload.ok ? 'PASS' : 'FAILED'}
            </span>
          )}
        </div>

        {assertions.length > 0 && (
          <div className="mb-3 space-y-1.5">
            {assertions.map((a) => {
              const passed = Boolean(a.payload.passed);
              return (
                <div
                  key={a.eventId}
                  className={`flex items-center gap-2 rounded border px-2.5 py-1.5 ${
                    passed
                      ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
                      : 'border-rose-500/30 bg-rose-950/20 text-rose-200'
                  }`}
                >
                  {passed ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                  )}
                  <span className="font-mono font-semibold">{String(a.payload.name)}</span>
                  <span className="text-slate-300">{String(a.payload.message ?? '')}</span>
                </div>
              );
            })}
          </div>
        )}

        <div className="space-y-1 font-mono text-[11px] text-slate-300">
          {events.length === 0 ? (
            <p className="text-slate-500">点击「零Key模拟」或「只读回放」立即观察 Agent 内部执行轨迹与前缀缓存命中。</p>
          ) : (
            events.map((e) => (
              <div key={e.eventId} className="rounded bg-slate-950/80 px-2 py-1">
                <span className="mr-2 text-sky-400">[{e.kind}]</span>
                <span className="break-all text-slate-300">{JSON.stringify(e.payload)}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <ByokSettingsDialog open={byokOpen} onClose={() => setByokOpen(false)} onSave={setByok} />
    </div>
  );
}
