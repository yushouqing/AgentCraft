'use client';

import { CheckCircle2, Cpu, GitBranch, HardDrive, Network, ShieldAlert, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { recordT1LabCompletion } from '@/lib/progress/record-t1-completion';
import {
  TOPOLOGY_MODES,
  VFS_FOUR_ZONES,
  simulateCascadeCancellation,
  type CascadeCancelResult,
  type TopologyModeId,
} from '@/lib/xray/multi-agent-topology';

type VizTab = 'os_model' | 'cascade';

export function MultiAgentTopologyVisualizer({
  chapterId,
  labId,
}: {
  chapterId?: string;
  labId?: string;
} = {}) {
  const [tab, setTab] = useState<VizTab>('os_model');
  const [modeId, setModeId] = useState<TopologyModeId>('isolated_process');
  const [winnerId, setWinnerId] = useState('worker-policy');
  const [raceResult, setRaceResult] = useState<CascadeCancelResult | null>(null);
  const [switchedTopology, setSwitchedTopology] = useState(false);
  const [completed, setCompleted] = useState(false);
  const recordedRef = useRef(false);

  useEffect(() => {
    if (switchedTopology && raceResult && !recordedRef.current) {
      recordedRef.current = true;
      setCompleted(true);
      if (chapterId && labId) {
        void recordT1LabCompletion(chapterId, labId, 2);
      }
    }
  }, [switchedTopology, raceResult, chapterId, labId]);

  const activeMode = TOPOLOGY_MODES.find((m) => m.id === modeId) ?? TOPOLOGY_MODES[1];

  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-sky-200">
            <Network className="h-4 w-4 text-sky-400" />
            多 Agent 操作系统同构与控制平面模拟器（零 Key 实时）
          </span>
          <p className="mt-0.5 text-[11px] text-slate-400">
            C# 一秒类比：VFS 四区就像容器隔离卷，首胜锁 + SIGTERM/SIGKILL 级联取消就是 .NET 的 CancellationTokenSource 回收其余并发 Task。
          </p>
        </div>
        <div role="tablist" aria-label="多 Agent 视图切换" className="flex flex-wrap gap-1.5">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'os_model'}
            onClick={() => setTab('os_model')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              tab === 'os_model'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            OS 拓扑 & VFS 四区
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'cascade'}
            onClick={() => setTab('cascade')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
              tab === 'cascade'
                ? 'bg-sky-500 text-slate-950'
                : 'border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            竞态锁 & 级联取消
          </button>
        </div>
      </div>

      {tab === 'os_model' && (
        <div role="tabpanel" className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {TOPOLOGY_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={modeId === m.id}
                onClick={() => {
                  setModeId(m.id);
                  setSwitchedTopology(true);
                }}
                className={`rounded-lg border p-2.5 text-left transition ${
                  modeId === m.id
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                }`}
              >
                <div className="font-semibold text-slate-100">{m.title}</div>
                <div className="mt-1 font-mono text-[10px] text-sky-300">{m.osAnalogy}</div>
              </button>
            ))}
          </div>

          <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-sky-200">{activeMode.title}</span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                缓存复用：{activeMode.cacheReuse}
              </span>
            </div>
            <p className="text-slate-300">
              <strong className="text-slate-100">隔离强度：</strong>
              {activeMode.isolationLevel}
            </p>
            <p className="text-slate-300">
              <strong className="text-emerald-300">适用场景：</strong>
              {activeMode.bestFor}
            </p>
            <p className="text-rose-200/90">
              <strong className="text-rose-300">经典陷阱：</strong>
              {activeMode.pitfall}
            </p>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
              <HardDrive className="h-3.5 w-3.5 text-violet-400" />
              数据平面 VFS 四区隔离（只传句柄，不拷贝大文本）
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {VFS_FOUR_ZONES.map((z) => (
                <div key={z.mount} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-semibold text-violet-300">{z.mount}</span>
                    <span className="text-slate-400">{z.permission}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{z.purpose}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'cascade' && (
        <div role="tabpanel" className="space-y-4">
          <p className="leading-relaxed text-slate-300">
            模拟 4 路并行 Worker 在独立 <code className="text-sky-300">Git Worktree</code> 中同时执行核查。一旦某路率先拿到原子竞态锁，控制平面立即广播{' '}
            <code className="text-amber-300">SIGTERM</code>，对超时未退出的顽固子进程升级{' '}
            <code className="text-rose-300">SIGKILL</code>，确保零孤儿任务泄露与零重复扣款。
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-slate-300">
              <span>指定首胜 Worker：</span>
              <select
                value={winnerId}
                onChange={(e) => {
                  setWinnerId(e.target.value);
                  setRaceResult(null);
                }}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-100"
              >
                <option value="worker-policy">worker-policy</option>
                <option value="worker-price">worker-price</option>
                <option value="worker-stock">worker-stock</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => setRaceResult(simulateCascadeCancellation(winnerId, 'worker-fraud'))}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <GitBranch className="h-3.5 w-3.5" />
              触发首胜锁 + 级联取消
            </button>
          </div>

          {raceResult && (
            <div className="space-y-3" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-emerald-200">
                <span>获胜者：{raceResult.winnerId}</span>
                <span className="font-mono font-semibold">孤儿任务数：{raceResult.orphanCount}</span>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {raceResult.workers.map((w) => (
                  <div
                    key={w.id}
                    className={`rounded-lg border p-2.5 ${
                      w.state === 'completed_winner'
                        ? 'border-emerald-500/40 bg-emerald-950/20'
                        : w.state === 'killed_sigkill'
                          ? 'border-rose-500/40 bg-rose-950/20'
                          : 'border-amber-500/30 bg-amber-950/15'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-semibold text-slate-100">{w.id}</span>
                      <span className="text-slate-400">{w.worktreeBranch}</span>
                    </div>
                    <div className="mt-1 text-[11px] text-slate-300">{w.role}</div>
                    <div className="mt-1 font-mono text-[10px] text-sky-300">{w.signalNote}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-slate-300">
                <div className="mb-1 inline-flex items-center gap-1 text-amber-300">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  控制平面 WAL 信号轨迹
                </div>
                {raceResult.auditLog.map((line, idx) => (
                  <div key={`${idx}-${line}`}>{line}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div
        className={`rounded-lg border px-3 py-2 text-[11px] ${
          completed
            ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
            : 'border-slate-800 bg-slate-950/60 text-slate-400'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className={`h-3.5 w-3.5 ${completed ? 'text-emerald-400' : 'text-slate-600'}`} />
            {completed
              ? 'Lab 6.1 多 Agent 控制平面模拟已通关（已同步能力雷达）'
              : '切换拓扑对比并在「竞态锁 & 级联取消」触发一次取消即可点亮 Lab 6.1 通关'}
          </span>
          <span className="font-mono">{(switchedTopology ? 1 : 0) + (raceResult ? 1 : 0)}/2</span>
        </div>
      </div>
    </div>
  );
}
