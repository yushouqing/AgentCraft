'use client';

import { CheckCircle2, Flame, Gauge, Lightbulb, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { recordT1LabCompletion } from '@/lib/progress/record-t1-completion';

export function ContextCacheBudgetLab({
  chapterId = 'ch-01-02',
  labId = 'lab-01-02-sim',
  recordToRadar = true,
}: {
  chapterId?: string;
  labId?: string;
  recordToRadar?: boolean;
}) {
  const [putTimestampAtTop, setPutTimestampAtTop] = useState(true);
  const [useProgressiveSkills, setUseProgressiveSkills] = useState(false);
  const [compactEveryTwoTurns, setCompactEveryTwoTurns] = useState(false);
  const [turns, setTurns] = useState(20);
  const [verified, setVerified] = useState(false);

  const metrics = useMemo(() => {
    const basePromptTokens = useProgressiveSkills ? 1400 : 12000;
    const perTurnGrowth = 320;
    let totalUncached = 0;
    let totalCached = 0;

    for (let t = 1; t <= turns; t += 1) {
      const historyTokens = (t - 1) * perTurnGrowth;
      const totalInput = basePromptTokens + historyTokens;
      if (t === 1 || putTimestampAtTop) {
        totalUncached += totalInput;
      } else if (compactEveryTwoTurns && t % 2 === 1) {
        // Rewriting history from top every 2 turns invalidates prefix cache
        totalUncached += totalInput;
      } else {
        const cached = basePromptTokens + Math.max(0, historyTokens - perTurnGrowth);
        totalCached += cached;
        totalUncached += Math.max(0, totalInput - cached);
      }
    }

    const totalTokens = totalUncached + totalCached;
    const hitRate = totalTokens > 0 ? Math.round((totalCached / totalTokens) * 100) : 0;
    // Assume $3/M uncached input, $0.3/M cached input (90% cache discount)
    const billUsd = (totalUncached / 1_000_000) * 3.0 + (totalCached / 1_000_000) * 0.3;
    const ttftSec = putTimestampAtTop
      ? Number((1.1 + basePromptTokens / 4000).toFixed(1))
      : Number((0.45 + (useProgressiveSkills ? 0.25 : 0.7)).toFixed(2));
    const isOptimal = !putTimestampAtTop && useProgressiveSkills && !compactEveryTwoTurns && hitRate >= 70;

    return { totalTokens, hitRate, billUsd, ttftSec, isOptimal };
  }, [putTimestampAtTop, useProgressiveSkills, compactEveryTwoTurns, turns]);

  const handleConfirm = async () => {
    if (!metrics.isOptimal) return;
    setVerified(true);
    if (recordToRadar) {
      await recordT1LabCompletion(chapterId, labId, 3);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
            <Gauge className="h-4 w-4" />
            KV Cache 前缀缓存 & 成本账单诊所（可视化实验室）
          </span>
          <p className="mt-1 text-[11px] text-slate-400">
            大白话目标：拨动下面 3 个架构开关，亲眼看“首行塞时间戳”如何让账单暴涨 8 倍，并把缓存命中率调到 70% 以上！
          </p>
        </div>
        {verified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            最优配置已通关
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="text-[10px] text-slate-400">前缀缓存命中率（越高越省）</div>
          <div
            className={`mt-1 font-mono text-xl font-bold ${
              metrics.hitRate >= 70 ? 'text-emerald-400' : metrics.hitRate > 0 ? 'text-amber-300' : 'text-rose-400'
            }`}
          >
            {metrics.hitRate}%
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="text-[10px] text-slate-400">{turns} 轮会话估算输入账单</div>
          <div className="mt-1 font-mono text-xl font-bold text-sky-300">
            ${metrics.billUsd.toFixed(3)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="text-[10px] text-slate-400">首字等待延迟（TTFT）</div>
          <div className="mt-1 font-mono text-xl font-bold text-amber-300">{metrics.ttftSec}s</div>
        </div>
      </div>

      <div className="space-y-2">
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div>
            <div className="font-semibold text-slate-100">反模式开关 1：系统提示词第 1 行拼接秒级当前时间</div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              开启后，每轮开头字符都在变，相当于每轮撕掉草稿纸从头重算（缓存命中率直接归零）。
            </p>
          </div>
          <input
            type="checkbox"
            checked={putTimestampAtTop}
            onChange={(e) => setPutTimestampAtTop(e.target.checked)}
            className="mt-1 h-4 w-4 accent-rose-500"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div>
            <div className="font-semibold text-slate-100">优化开关 2：启用三层渐进式 Agent Skills（400 字目录按需加载）</div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              不再把 30 套完整售后 SOP（12K Token）每次全塞进开头，大幅削减基线输入体积。
            </p>
          </div>
          <input
            type="checkbox"
            checked={useProgressiveSkills}
            onChange={(e) => setUseProgressiveSkills(e.target.checked)}
            className="mt-1 h-4 w-4 accent-emerald-500"
          />
        </label>

        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div>
            <div className="font-semibold text-slate-100">反模式开关 3：每 2 轮从头重写历史做激进压缩</div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              频繁改写前半段历史会反复击穿前缀缓存——体现 Stage 5 揭示的「优化叠加非线性陷阱」。
            </p>
          </div>
          <input
            type="checkbox"
            checked={compactEveryTwoTurns}
            onChange={(e) => setCompactEveryTwoTurns(e.target.checked)}
            className="mt-1 h-4 w-4 accent-amber-500"
          />
        </label>

        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-300">模拟对话轮数：{turns} 轮</span>
            <span className="font-mono text-slate-400">累计处理 {metrics.totalTokens.toLocaleString()} Token</span>
          </div>
          <input
            type="range"
            min={5}
            max={30}
            value={turns}
            onChange={(e) => setTurns(Number(e.target.value))}
            className="mt-2 w-full accent-sky-400"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-500/30 bg-sky-950/20 p-3">
        <div className="flex items-start gap-2 text-[11px] text-sky-100">
          {metrics.isOptimal ? (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <Flame className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>
            {metrics.isOptimal
              ? '太棒了！你已同时满足：冻结静态前缀 + 渐进式技能瘦身 + 避免频繁重写击穿缓存。'
              : '排查提示：请关掉会击穿缓存的反模式开关，并打开按需技能瘦身开关，观察命中率与账单变化。'}
          </span>
        </div>
        <button
          type="button"
          disabled={!metrics.isOptimal}
          onClick={() => void handleConfirm()}
          className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          {verified ? '已记录实验通关' : '确认最优架构并打卡'}
        </button>
      </div>
    </div>
  );
}
