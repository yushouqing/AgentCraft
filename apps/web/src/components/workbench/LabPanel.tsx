'use client';

import { python } from '@codemirror/lang-python';
import CodeMirror from '@uiw/react-codemirror';
import { CheckCircle2, KeyRound, Play, RotateCcw, Square, XCircle, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PrefixCacheInspector } from '@/components/xray/PrefixCacheInspector';
import { StateDiffViewer } from '@/components/xray/StateDiffViewer';
import { TraceWaterfall } from '@/components/xray/TraceWaterfall';
import type { AgentTraceEvent, LabExecutionRunner } from '@/lib/types/runner';
import { PyodideWorkerRunner } from '@/runners/pyodide-runner';
import { ReplayRunner } from '@/runners/replay-runner';
import { byokKeyStore, type ByokProvider } from '@/store/key-store';
import { ByokSettingsDialog, type ByokSelection } from './ByokSettingsDialog';

interface LabPanelProps {
  labId: string;
  starterCode: string;
  pyodideRunner?: LabExecutionRunner;
  replayRunner?: LabExecutionRunner;
  onPass?: (summary: {
    passed: number;
    total: number;
    mode: 'simulator' | 'live';
    code: string;
  }) => void;
}

type XRayTab = 'overview' | 'cache' | 'waterfall' | 'diff' | 'raw';

const HYDRATE_PROVIDERS: Array<{ id: ByokProvider; defaultModel: string }> = [
  { id: 'openai', defaultModel: 'gpt-4o-mini' },
  { id: 'deepseek', defaultModel: 'deepseek-chat' },
  { id: 'anthropic', defaultModel: 'claude-sonnet-4-5' },
  { id: 'gemini', defaultModel: 'gemini-2.5-flash' },
  { id: 'openrouter', defaultModel: 'openai/gpt-4o-mini' },
];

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
  const [xrayTab, setXrayTab] = useState<XRayTab>('overview');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setCode(starterCode);
    setEvents([]);
  }, [labId, starterCode]);

  useEffect(() => {
    for (const p of HYDRATE_PROVIDERS) {
      const saved = byokKeyStore.getKey(p.id);
      if (saved) {
        setByok({ provider: p.id, model: p.defaultModel, apiKey: saved });
        break;
      }
    }
  }, []);

  const runners = useMemo(
    () => ({
      pyodide: pyodideRunner ?? new PyodideWorkerRunner(),
      replay: replayRunner ?? new ReplayRunner(),
    }),
    [pyodideRunner, replayRunner]
  );

  useEffect(() => {
    return () => {
      void runners.pyodide.abort(labId);
      void runners.replay.abort(labId);
    };
  }, [runners, labId]);

  const assertions = events.filter((e) => e.kind === 'assertion_result');
  const stdoutLines = events.filter((e) => e.kind === 'stdout' || e.kind === 'stderr');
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
    try {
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
          if (mountedRef.current) setEvents([...collected]);
        }
      );
    } catch (err) {
      const errEv: AgentTraceEvent = {
        eventId: `panel-err-${Date.now()}`,
        timestampMs: Date.now(),
        kind: 'run_complete',
        payload: { ok: false, error: err instanceof Error ? err.message : 'Execution failed' },
      };
      collected.push(errEv);
      if (mountedRef.current) setEvents([...collected]);
    } finally {
      if (mountedRef.current) setRunning(false);
    }

    if (!mountedRef.current) return;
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
        <span className="font-mono text-xs font-semibold text-sky-300">{labId} / main.py</span>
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

      <div className="max-h-96 overflow-auto p-3 text-xs">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label="Agent X 光透视视图" className="flex flex-wrap gap-1">
            {(
              [
                { key: 'overview', label: '断言与输出' },
                { key: 'cache', label: 'KV Cache X光' },
                { key: 'waterfall', label: '执行瀑布树' },
                { key: 'diff', label: '状态 Diff' },
                { key: 'raw', label: '原始轨迹' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={xrayTab === t.key}
                onClick={() => setXrayTab(t.key)}
                className={`rounded px-2 py-1 text-[11px] font-medium ${
                  xrayTab === t.key
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                    : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {lastComplete && (
            <span
              className={`rounded px-2 py-0.5 font-mono text-[11px] ${
                lastComplete.payload.ok
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {lastComplete.payload.ok ? 'PASS' : 'FAILED'}
            </span>
          )}
        </div>

        {xrayTab === 'overview' && (
          <div className="space-y-2.5">
            {assertions.length > 0 && (
              <div className="space-y-1.5">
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

            {stdoutLines.length > 0 && (
              <pre className="overflow-auto rounded bg-slate-950 p-2 font-mono text-[11px] text-slate-200">
                {stdoutLines.map((l) => String(l.payload.text ?? '')).join('\n')}
              </pre>
            )}

            {Boolean(lastComplete?.payload.error) && (
              <pre className="overflow-auto rounded border border-rose-500/40 bg-rose-950/30 p-2 font-mono text-[11px] text-rose-200">
                {String(lastComplete?.payload.error)}
              </pre>
            )}

            {events.length === 0 && (
              <p className="text-slate-500">
                点击「零Key模拟」真实运行上方 Python 代码，并切换标签页用 X 光透视缓存命中、执行耗时与状态栏 Diff。
              </p>
            )}
          </div>
        )}

        {xrayTab === 'cache' && <PrefixCacheInspector events={events} />}
        {xrayTab === 'waterfall' && <TraceWaterfall events={events} />}
        {xrayTab === 'diff' && <StateDiffViewer events={events} />}
        {xrayTab === 'raw' && (
          <div className="space-y-1 font-mono text-[11px] text-slate-300">
            {events.map((e) => (
              <div key={e.eventId} className="rounded bg-slate-950/80 px-2 py-1">
                <span className="mr-2 text-sky-400">[{e.kind}]</span>
                <span className="break-all text-slate-300">{JSON.stringify(e.payload)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <ByokSettingsDialog open={byokOpen} onClose={() => setByokOpen(false)} onSave={setByok} />
    </div>
  );
}
