import type { Metadata } from 'next';
import Link from 'next/link';
import { AgentFlowStudio } from '@/components/studio/AgentFlowStudio';

export const metadata: Metadata = {
  title: '可视化 Agent 编排画布 & 代码编译器',
  description: '自由拼装 10 大 AI Agent 工程积木，单步追踪数据包与红线拦截，并一键实时编译导出 Python 与 C# (.NET 9) 生产骨架代码。',
};

export default function StudioPage() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-sky-500/15 px-3 py-1 font-mono text-xs text-sky-300">
            AGENTCRAFT 5.0 · VISUAL FLOW STUDIO & COMPILER
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-50">
            可视化 Agent 架构编排画布 & Python / C# 实时编译器
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            大白话：像搭乐高一样勾选拼装防线与工具，发射真实或攻击数据包看光流如何穿梭，并一键把画好的架构直接编译成可落地的 Python / .NET 9 代码。
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/debugger"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            黑匣子 Trace 排障器 →
          </Link>
          <Link
            href="/eval-arena"
            className="rounded-lg bg-sky-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
          >
            30 题 A/B 评测竞技场 →
          </Link>
        </div>
      </header>

      <AgentFlowStudio />
    </main>
  );
}
