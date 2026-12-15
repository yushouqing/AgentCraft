import type { Metadata } from 'next';
import Link from 'next/link';
import { FinOpsCalculator } from '@/components/finops/FinOpsCalculator';

export const metadata: Metadata = {
  title: 'Agent FinOps 成本与路由算账台',
  description: '实时测算不同日活规模下，前缀缓存、大小模型分层路由与上下文压缩带来的月度美元/人民币账单降幅与首字延迟提速。',
};

export default function FinOpsPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-xs text-emerald-300">
            FINOPS CALCULATOR · 生产架构立项 ROI 测算台
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-50">
            AI Agent FinOps 成本与延迟实时算账台
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            大白话：上线 AI Agent 老板最关心“一个月到底烧多少钱”？调节下方业务规模与工程优化杠杆，一键生成可直接贴进立项汇报的 Markdown 测算表。
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <Link
            href="/playground"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            打开活体沙盒
          </Link>
          <Link
            href="/interview"
            className="rounded-lg bg-sky-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
          >
            去模拟面试 & .NET 9 脚手架 →
          </Link>
        </div>
      </header>

      <FinOpsCalculator />
    </main>
  );
}
