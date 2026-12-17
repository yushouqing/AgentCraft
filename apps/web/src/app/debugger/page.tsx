import type { Metadata } from 'next';
import Link from 'next/link';
import { TraceDebugger } from '@/components/debugger/TraceDebugger';

export const metadata: Metadata = {
  title: 'OTel Trace 生产事故黑匣子排障器',
  description: '高仿 LangSmith/Jaeger 瀑布时间轴：深入 6 场真实 AI Agent 生产事故黑匣子，逐个排查 Span 锁定真凶并重放验证最小修复补丁。',
};

export default function DebuggerPage() {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-rose-500/15 px-3 py-1 font-mono text-xs text-rose-300">
            AGENTCRAFT 5.0 · TRACE FLIGHT RECORDER & SRE DEBUGGER
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-50">
            生产事故 OTel Trace 黑匣子排障器（锁定肇事 Span → 补丁重放）
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            资深架构师的看家本领不是盲改代码，而是 3 分钟从多层级联 Span 瀑布树里揪出死亡螺旋、缓存断崖、MCP 下毒或孤儿任务真凶。
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            href="/studio"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            ← 返回 Flow Studio 画布
          </Link>
          <Link
            href="/eval-arena"
            className="rounded-lg bg-sky-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
          >
            30 题 A/B 评测竞技场 →
          </Link>
        </div>
      </header>

      <TraceDebugger />
    </main>
  );
}
