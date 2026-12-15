import type { Metadata } from 'next';
import Link from 'next/link';
import { ShopPilotPlayground } from '@/components/playground/ShopPilotPlayground';

export const metadata: Metadata = {
  title: 'ShopPilot 活体集成沙盒',
  description: '零 Key 实时开关 6 大核心工程防线，亲手对 ShopPilot 发起查单、提示注入、跨租户套话与十万行报表压力测试。',
};

export default function PlaygroundPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="rounded-full bg-sky-500/15 px-3 py-1 font-mono text-xs text-sky-300">
            LIVE PLAYGROUND · 6 枚工程架构开关实时推演
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-50">
            ShopPilot 活体集成沙盒（先拆防线看翻车，再开防线看拦截）
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            把 31 章学到的 ReAct、KV Cache、XML 隔离、WAL 账本、Sidecar 两段式与服务端真值校验浓缩到同一台对话沙盒，所见即所得。
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <Link
            href="/shoppilot"
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:bg-slate-800"
          >
            查看 v0.1 → v1.0 演化图谱
          </Link>
          <Link
            href="/finops"
            className="rounded-lg bg-sky-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
          >
            去 FinOps 算成本账 →
          </Link>
        </div>
      </header>

      <ShopPilotPlayground />
    </main>
  );
}
