'use client';

import { python } from '@codemirror/lang-python';
import dynamic from 'next/dynamic';
import {
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  GitCompareArrows,
  KeyRound,
  Lightbulb,
  Play,
  RotateCcw,
  Square,
  Target,
  Undo2,
  XCircle,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import { PrefixCacheInspector } from '@/components/xray/PrefixCacheInspector';
import { StateDiffViewer } from '@/components/xray/StateDiffViewer';
import { TraceWaterfall } from '@/components/xray/TraceWaterfall';
import { useCopyFeedback } from '@/hooks/useCopyFeedback';
import { computeLineDiff } from '@/lib/diff/line-diff';
import { buildSocraticDiagnosis } from '@/lib/lab/socratic-hint';
import { PUBLIC_LLM_PROVIDERS } from '@/lib/proxy/providers';
import type { AgentTraceEvent, LabExecutionRunner } from '@/lib/types/runner';
import { getSharedPyodideRunner, PyodideWorkerRunner } from '@/runners/pyodide-runner';
import { ReplayRunner } from '@/runners/replay-runner';
import { byokKeyStore } from '@/store/key-store';
import type { ByokSelection } from './ByokSettingsDialog';

const CodeMirror = dynamic(() => import('@uiw/react-codemirror'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[320px] items-center justify-center bg-slate-950 font-mono text-xs text-slate-500">
      正在载入 Python 代码编辑器...
    </div>
  ),
});

const ByokSettingsDialog = dynamic(
  () => import('./ByokSettingsDialog').then((m) => m.ByokSettingsDialog),
  { ssr: false }
);

const SocraticAiTutorDrawer = dynamic(
  () => import('./SocraticAiTutorDrawer').then((m) => m.SocraticAiTutorDrawer),
  { ssr: false }
);

interface LabPanelProps {
  labId: string;
  starterCode: string;
  challengeCode?: string;
  challengeHints?: string[];
  initialDraftCode?: string;
  onDraftChange?: (code: string) => void;
  pyodideRunner?: LabExecutionRunner;
  replayRunner?: LabExecutionRunner;
  enableReplay?: boolean;
  onPass?: (summary: {
    passed: number;
    total: number;
    mode: 'simulator' | 'live';
    solvedMode: 'challenge' | 'solution_assisted';
    code: string;
  }) => void;
}

type XRayTab = 'overview' | 'cache' | 'waterfall' | 'diff' | 'raw';

const HYDRATE_PROVIDERS = PUBLIC_LLM_PROVIDERS;

export function LabPanel({
  labId,
  starterCode,
  challengeCode,
  challengeHints = [],
  initialDraftCode,
  onDraftChange,
  pyodideRunner,
  replayRunner,
  enableReplay = true,
  onPass,
}: LabPanelProps) {
  const hasChallenge = Boolean(challengeCode && challengeCode.trim().length > 0);
  const baseCode = hasChallenge ? (challengeCode as string) : starterCode;
  const [editorMode, setEditorMode] = useState<'challenge' | 'diff' | 'solution'>(hasChallenge ? 'challenge' : 'solution');
  const [code, setCode] = useState(initialDraftCode ?? baseCode);
  const [revealedHints, setRevealedHints] = useState(0);
  const [events, setEvents] = useState<AgentTraceEvent[]>([]);
  const [lastSolvedMode, setLastSolvedMode] = useState<'challenge' | 'solution_assisted' | null>(null);
  const [draftRevision, setDraftRevision] = useState(0);
  const [running, setRunning] = useState(false);
  const [byokOpen, setByokOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [byok, setByok] = useState<ByokSelection | null>(null);
  const [xrayTab, setXrayTab] = useState<XRayTab>('overview');
  const { copied, copy } = useCopyFeedback();
  const mountedRef = useRef(true);
  const dirtyRef = useRef(false);
  const challengeDraftRef = useRef<string>(initialDraftCode ?? baseCode);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    dirtyRef.current = false;
    const nextBase = challengeCode && challengeCode.trim().length > 0 ? challengeCode : starterCode;
    setEditorMode(challengeCode && challengeCode.trim().length > 0 ? 'challenge' : 'solution');
    setCode(initialDraftCode ?? nextBase);
    challengeDraftRef.current = initialDraftCode ?? nextBase;
    setRevealedHints(0);
    setLastSolvedMode(null);
    setEvents([]);
  }, [labId, starterCode, challengeCode]);

  const editorModeRef = useRef<'challenge' | 'diff' | 'solution'>(hasChallenge ? 'challenge' : 'solution');
  editorModeRef.current = editorMode;

  useEffect(() => {
    if (initialDraftCode !== undefined && !dirtyRef.current) {
      challengeDraftRef.current = initialDraftCode;
      setDraftRevision((r) => r + 1);
      if (!hasChallenge || editorModeRef.current === 'challenge') {
        setCode(initialDraftCode);
      }
    }
  }, [initialDraftCode, hasChallenge]);

  useEffect(() => {
    const profile = byokKeyStore.getProfile();
    if (profile) {
      const savedKey = byokKeyStore.getKey(profile.provider);
      if (savedKey) {
        setByok({ provider: profile.provider, model: profile.model, apiKey: savedKey });
        return;
      }
    }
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
      pyodide: pyodideRunner ?? getSharedPyodideRunner(),
      replay: replayRunner ?? new ReplayRunner(),
    }),
    [pyodideRunner, replayRunner]
  );

  useEffect(() => {
    return () => {
      // Preserve healthy shared WASM worker across chapter switches; only abort if actively executing
      if (runners.pyodide instanceof PyodideWorkerRunner) {
        void runners.pyodide.abortIfRunning(labId);
      } else {
        void runners.pyodide.abort(labId);
      }
      void runners.replay.abort(labId);
    };
  }, [runners, labId]);

  const assertions = events.filter((e) => e.kind === 'assertion_result');
  const stdoutLines = events.filter((e) => e.kind === 'stdout' || e.kind === 'stderr');
  const lastComplete = [...events].reverse().find((e) => e.kind === 'run_complete');
  const tokenSummary = useMemo(() => {
    let prompt = 0;
    let completion = 0;
    for (const ev of events) {
      if (ev.kind !== 'llm_response') continue;
      const src =
        (ev.payload.usage as Record<string, unknown> | undefined) ??
        (ev.payload as Record<string, unknown>);
      const p = Number(src.prompt_tokens ?? 0);
      const c = Number(src.completion_tokens ?? 0);
      if (Number.isFinite(p) && p > 0) prompt += p;
      if (Number.isFinite(c) && c > 0) completion += c;
    }
    const estUsd = (prompt / 1_000_000) * 0.5 + (completion / 1_000_000) * 1.5;
    return { prompt, completion, total: prompt + completion, estUsd };
  }, [events]);

  const diffLines = useMemo(
    () => (hasChallenge && editorMode === 'diff' ? computeLineDiff(challengeDraftRef.current, starterCode) : []),
    [hasChallenge, editorMode, starterCode, code, draftRevision]
  );

  const socraticHint = useMemo(
    () => buildSocraticDiagnosis({ code, events, hasChallenge }),
    [code, events, hasChallenge]
  );

  const execute = async (kind: 'simulator' | 'live' | 'replay') => {
    if (kind === 'live' && !byok?.apiKey) {
      setByokOpen(true);
      return;
    }

    dirtyRef.current = true;
    setEvents([]);
    setRunning(true);
    const collected: AgentTraceEvent[] = [];

    const runCode = editorMode === 'diff' ? challengeDraftRef.current : code;
    const activeSolvedMode: 'challenge' | 'solution_assisted' =
      !hasChallenge || editorMode !== 'solution' ? 'challenge' : 'solution_assisted';

    const runner = kind === 'replay' ? runners.replay : runners.pyodide;
    try {
      await runner.run(
        {
          labId,
          files: { 'main.py': runCode },
          entryPoint: 'main.py',
          mode: kind === 'replay' ? 'replay' : 'pyodide',
          pyodideBackend: kind === 'live' ? 'live' : 'simulator',
          llmConfig:
            kind === 'live' && byok
              ? { provider: byok.provider, model: byok.model, apiKey: byok.apiKey }
              : undefined,
          timeoutMs: 45_000,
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
      setLastSolvedMode(activeSolvedMode);
      onPass?.({ passed, total, mode: kind, solvedMode: activeSolvedMode, code: runCode });
    }
  };

  const stopRun = async () => {
    const pyAbort =
      runners.pyodide instanceof PyodideWorkerRunner
        ? runners.pyodide.abortIfRunning(labId)
        : runners.pyodide.abort(labId);
    await Promise.all([pyAbort, runners.replay.abort(labId)]);
    setRunning(false);
  };

  return (
    <div
      className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-900/80"
      onKeyDownCapture={(e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !running) {
          const target = e.target instanceof HTMLElement ? e.target : null;
          if (!target || target.closest('[role="dialog"]')) return;
          if (!target.closest('.cm-editor')) return;
          e.preventDefault();
          e.stopPropagation();
          void execute('simulator');
        }
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2.5">
        <span className="font-mono text-xs font-semibold text-sky-300">{labId} / main.py</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={running}
            onClick={() => void execute('simulator')}
            title="无需任何 API Key，在浏览器内用内置确定性模拟器运行你的 Python 代码"
            className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            零Key模拟
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => void execute('live')}
            title="使用你自己的 API Key（BYOK）连接真实大模型运行实验，Key 仅保存在本地浏览器"
            className="inline-flex items-center gap-1 rounded-md bg-sky-500/20 px-2.5 py-1 text-xs font-medium text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30 disabled:opacity-50"
          >
            <Zap className="h-3.5 w-3.5" />
            真实模型
          </button>
          {enableReplay && (
            <button
              type="button"
              disabled={running}
              onClick={() => void execute('replay')}
              title="小白推荐先点这里：零消耗回放一遍标准执行轨迹与断言结果，看懂再动手改代码"
              className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              只读回放
            </button>
          )}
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
            disabled={
              running ||
              editorMode === 'diff' ||
              code === (editorMode === 'challenge' ? baseCode : starterCode)
            }
            onClick={() => {
              const target = editorMode === 'challenge' ? baseCode : starterCode;
              dirtyRef.current = true;
              setCode(target);
              if (!hasChallenge || editorMode === 'challenge') {
                challengeDraftRef.current = target;
                setDraftRevision((r) => r + 1);
                onDraftChange?.(target);
              }
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-40"
            title="重置当前模式代码"
          >
            <Undo2 className="h-3.5 w-3.5" />
            重置
          </button>
          <button
            type="button"
            onClick={() => copy(editorMode === 'diff' ? challengeDraftRef.current : code)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
            title="复制当前 Python 代码"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setTutorOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-500/10 px-2 py-1 text-xs font-medium text-sky-200 hover:bg-sky-500/20"
            title="打开苏格拉底 AI 助教（启发式排查，不直接剧透答案）"
          >
            <Bot className="h-3.5 w-3.5 text-sky-400" />
            <span className="hidden sm:inline">AI 助教</span>
          </button>
          <button
            type="button"
            onClick={() => setByokOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800"
            title={byok ? `当前 BYOK：${byok.provider} / ${byok.model}` : '配置 BYOK API Key'}
          >
            <KeyRound className={`h-3.5 w-3.5 ${byok ? 'text-emerald-400' : ''}`} />
            {byok && <span className="hidden max-w-[90px] truncate font-mono text-[10px] text-emerald-300 xl:inline">{byok.model}</span>}
          </button>
        </div>
      </div>

      {hasChallenge && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/70 px-3 py-1.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (editorMode === 'challenge') return;
                setEditorMode('challenge');
                setCode(challengeDraftRef.current);
              }}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
                editorMode === 'challenge'
                  ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Target className="h-3 w-3" />
              动手挑战（TODO）
            </button>
            <button
              type="button"
              onClick={() => {
                if (editorMode === 'diff') return;
                if (editorMode === 'challenge') challengeDraftRef.current = code;
                setEditorMode('diff');
              }}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
                editorMode === 'diff'
                  ? 'bg-violet-500/20 text-violet-200 ring-1 ring-violet-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitCompareArrows className="h-3 w-3" />
              Diff 对比
            </button>
            <button
              type="button"
              onClick={() => {
                if (editorMode === 'solution') return;
                if (editorMode === 'challenge') challengeDraftRef.current = code;
                setEditorMode('solution');
                setCode(starterCode);
              }}
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
                editorMode === 'solution'
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="h-3 w-3" />
              参考解答
            </button>
          </div>

          {challengeHints.length > 0 && (
            <button
              type="button"
              onClick={() => setRevealedHints((n) => (n >= challengeHints.length ? 0 : n + 1))}
              className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-950/20 px-2 py-0.5 text-[11px] text-amber-200 hover:bg-amber-950/40"
            >
              <Lightbulb className="h-3 w-3" />
              {revealedHints === 0
                ? `查看分步提示（共 ${challengeHints.length} 条）`
                : revealedHints < challengeHints.length
                  ? `下一条提示（${revealedHints}/${challengeHints.length}）`
                  : '收起提示'}
            </button>
          )}
        </div>
      )}

      {hasChallenge && revealedHints > 0 && (
        <div className="space-y-1 border-b border-amber-500/25 bg-amber-950/15 px-3 py-2 text-[11px] text-amber-100">
          {challengeHints.slice(0, revealedHints).map((hint, idx) => (
            <div key={hint}>
              <strong className="font-mono text-amber-300">提示 {idx + 1}：</strong>
              <InlineCodeText text={hint} />
            </div>
          ))}
        </div>
      )}

      <div className="min-h-[260px] flex-1 overflow-auto border-b border-slate-800 bg-slate-950 text-xs">
        {hasChallenge && editorMode === 'diff' ? (
          <div className="h-[320px] overflow-auto p-3 font-mono text-[11px] leading-relaxed" aria-label="挑战代码与参考解答逐行差异对比">
            <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5 text-[10px] text-slate-400">
              <span>- 你的当前挑战草稿（红） vs + 参考解答（绿）</span>
              <button
                type="button"
                onClick={() => {
                  setEditorMode('challenge');
                  setCode(challengeDraftRef.current);
                }}
                className="rounded border border-slate-700 px-2 py-0.5 text-sky-300 hover:bg-slate-800"
              >
                返回编辑草稿
              </button>
            </div>
            {diffLines.map((line, idx) => (
              <div
                key={`${idx}-${line.kind}`}
                className={`whitespace-pre px-2 py-0.5 ${
                  line.kind === 'added'
                    ? 'bg-emerald-950/50 text-emerald-200'
                    : line.kind === 'removed'
                      ? 'bg-rose-950/50 text-rose-200'
                      : 'text-slate-400'
                }`}
              >
                <span className="mr-2 inline-block w-3 select-none opacity-70">
                  {line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' '}
                </span>
                {line.text}
              </div>
            ))}
          </div>
        ) : (
          <CodeMirror
            value={code}
            height="320px"
            theme="dark"
            extensions={[python()]}
            onChange={(val) => {
              dirtyRef.current = true;
              setCode(val);
              if (!hasChallenge || editorMode === 'challenge') {
                challengeDraftRef.current = val;
                onDraftChange?.(val);
              }
            }}
          />
        )}
      </div>

      <div className="max-h-96 overflow-auto p-3 text-xs">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div role="tablist" aria-label="Agent X 光透视视图" className="flex flex-wrap gap-1">
            {(
              [
                { key: 'overview', label: '断言与输出', hint: '查看测试是否通过与标准打印日志' },
                { key: 'cache', label: 'KV Cache X光', hint: '透视系统提示词前缀命中率，看每一轮省了多少钱' },
                { key: 'waterfall', label: '执行瀑布树', hint: '按时间轴查看模型思考、工具调用的每一步耗时' },
                { key: 'diff', label: '状态 Diff', hint: '对比每一轮上下文消息数组新增了哪些字段' },
                { key: 'raw', label: '原始轨迹', hint: '查看底层 JSON 轨迹事件流' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                title={t.hint}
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

          <div className="flex flex-wrap items-center gap-1.5">
            {tokenSummary.total > 0 && (
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                {tokenSummary.total} tok · ~${tokenSummary.estUsd.toFixed(4)}
              </span>
            )}
            {lastComplete && Boolean(lastComplete.payload.ok) && lastSolvedMode && (
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                  lastSolvedMode === 'challenge'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-sky-500/20 text-sky-200'
                }`}
              >
                {lastSolvedMode === 'challenge' ? '独立挑战通关' : '参考解答验证'}
              </span>
            )}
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
        </div>

        <div role="tabpanel" aria-label="实验输出与 X 光视图内容">
          {xrayTab === 'overview' && (
          <div className="space-y-2.5">
            {socraticHint && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-950/25 p-3 text-[11px] text-amber-100">
                <div className="flex items-center gap-1.5 font-semibold text-amber-300">
                  <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    苏格拉底无剧透诊断：<InlineCodeText text={socraticHint.headline} />
                  </span>
                </div>
                <p className="mt-1 leading-relaxed text-amber-100/90">
                  <InlineCodeText text={socraticHint.plainExplanation} />
                </p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-amber-200/90">
                  {socraticHint.guidingQuestions.map((q) => (
                    <li key={q}>
                      <InlineCodeText text={q} />
                    </li>
                  ))}
                </ul>
                {socraticHint.csharpBridge && (
                  <p className="mt-1.5 rounded bg-slate-950/60 px-2 py-1 text-[10px] text-sky-300">
                    C# 视角提示：<InlineCodeText text={socraticHint.csharpBridge} />
                  </p>
                )}
              </div>
            )}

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
              <div className="space-y-2 rounded border border-rose-500/40 bg-rose-950/30 p-2">
                <pre className="overflow-auto font-mono text-[11px] text-rose-200">
                  {String(lastComplete?.payload.error)}
                </pre>
                {enableReplay &&
                  /timed out|CDN|mirror|Pyodide|fetch/i.test(String(lastComplete?.payload.error)) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-500/25 pt-2 text-[11px] text-amber-200">
                      <span>弱网或离线环境下加载浏览器 Python 运行时较慢？</span>
                      <button
                        type="button"
                        onClick={() => void execute('replay')}
                        className="rounded bg-amber-500 px-2.5 py-1 font-semibold text-slate-950 hover:bg-amber-400"
                      >
                        改用零等待「只读回放」
                      </button>
                    </div>
                  )}
              </div>
            )}

            {running && events.length === 0 && (
              <p className="rounded border border-sky-500/30 bg-sky-950/20 px-3 py-2 text-sky-200">
                正在执行中（首次运行需从 CDN 拉取浏览器 Python 3.12 运行时约 3–8 秒，后续秒级复用{enableReplay ? '；点击「只读回放」可零等待即时体验 X 光视图' : ''}）...
              </p>
            )}

            {!running && events.length === 0 && (
              <p className="text-slate-400">
                点击 <strong className="text-emerald-300">「零Key模拟」</strong> 在浏览器内真实运行上方 Python 代码（支持自由编辑、自动保存草稿）
                {enableReplay ? (
                  <>
                    ；或点击 <strong className="text-slate-200">「只读回放」</strong> 零等待查看 KV Cache X 光、执行瀑布树与状态 Diff。
                  </>
                ) : (
                  '，完成后可切换「源码与单测 / CLI 离线验收」查看完整企业工程代码。'
                )}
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
      </div>

      <ByokSettingsDialog
        open={byokOpen}
        onClose={() => setByokOpen(false)}
        onSave={(sel) => setByok(sel.apiKey.trim() ? sel : null)}
      />

      <SocraticAiTutorDrawer
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        labId={labId}
        code={hasChallenge && editorMode === 'diff' ? challengeDraftRef.current : code}
        failedSummary={
          lastComplete?.payload.error
            ? String(lastComplete.payload.error)
            : assertions.find((a) => !a.payload.passed)
              ? `${String(assertions.find((a) => !a.payload.passed)?.payload.name ?? '')}: ${String(assertions.find((a) => !a.payload.passed)?.payload.message ?? '')}`
              : null
        }
        byok={byok}
        onOpenByok={() => setByokOpen(true)}
      />
    </div>
  );
}
