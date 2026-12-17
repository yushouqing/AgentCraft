import type { Metadata } from 'next';
import Link from 'next/link';
import { EvalArenaClient } from '@/components/eval-arena/EvalArenaClient';

export const metadata: Metadata = {
  title: '30 题 A/B 实时评测竞技场与 CI 门禁',
  description: '在 30 道 ShopPilot 电商金标准测试集上实时跑通方案 A vs B 对照，用精确 McNemar 检验、Pass^3 稳定率与零容忍幻觉 Veto 裁决是否允许上线。',
};

export default function EvalArenaPage() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-xs text-emerald-300">
            AGENTCRAFT 5.0 · 30-CASE A/B EVAL ARENA & CI GATE
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-50">
            30 题基准测试 A/B 竞技场 & McNemar 统计发布门禁
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            大白话：告别“肉眼看 3 条好例子就上线”！亲手调参跑完 30 题金标准测试集，看冷酷的统计学门禁如何拦截假提升、否决幻觉方案、放行真正硬核的工程改进。
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/debugger"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            ← 黑匣子排障器
          </Link>
          <Link
            href="/map"
            className="rounded-lg bg-sky-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
          >
            知识星云图谱 & 代码解剖 →
          </Link>
        </div>
      </header>

      <EvalArenaClient />
    </main>
  );
}
