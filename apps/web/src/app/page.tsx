import { ArrowRight, Cpu, Layers, Radar, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

const MASTERY_LEVELS = [
  {
    level: 'L1 小白破冰期',
    stages: 'Stage 0 – Stage 1 (前两章)',
    summary: '零 AI / Python 门槛起步：Token 直觉、C# 工程师 20% 极速 Python 映射、亲手写出 30 行 ShopPilot v0.1 ReAct 查单 Agent。',
    version: 'ShopPilot v0.1 → v0.2a',
  },
  {
    level: 'L2 工程入门期',
    stages: 'Stage 1 (后三章) – Stage 3',
    summary: '攻克缓存省钱、状态栏、Skills、混合 RAG & User as Code、MCP 协议、Sidecar 隔离与异步事件驱动。',
    version: 'ShopPilot v0.2 → v0.4',
  },
  {
    level: 'L3 生产架构期',
    stages: 'Stage 4 – Stage 5',
    summary: '掌握 7 工具通用 Coding 内核、Docker 沙盒、四层故障熔断、OpenTelemetry 追踪、配对统计评测与受控双循环进化。',
    version: 'ShopPilot v0.5 → v0.6',
  },
  {
    level: 'L4 专家前沿期',
    stages: 'Stage 6',
    summary: '操作系统同构多 Agent 协作、实时语音/GUI 快慢解耦、Agent 后训练闭环与 C# .NET 9 中台企业融合。',
    version: 'ShopPilot v1.0 专家版',
  },
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-14">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 lg:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
          <Cpu className="h-3.5 w-3.5" />
          面向 C# 软件工程师 · 零 Key 浏览器 Python 实操 · 紧跟 2026+ 前沿
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
          从 0 基础小白到 AI Agent 专家的工程养成之路
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          用你最熟悉的 C# 架构思维切入主流 Python Agent 工程体系。全站沿{' '}
          <span className="font-mono text-sky-300">ShopPilot v0.1 → v1.0</span>{' '}
          一条真实业务主线逐步演化，每章标配原创案例、零门槛浏览器可编程实验与 L1/L2/L3 三阶知识延伸。
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/learn/stage-00/ch-00-01"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            开始 Stage 0 第一课
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/tech-radar"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Radar className="h-4 w-4 text-violet-400" />
            浏览 2026+ 技术雷达
          </Link>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-slate-100">
            <Layers className="h-5 w-5 text-sky-400" />
            四阶平滑爬坡路线图（7 阶段 · 31 章 · 45 原创案例 · 37 项实战）
          </h2>
          <span className="inline-flex items-center gap-1 text-xs text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            稳态规范与前沿研究清晰分级
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {MASTERY_LEVELS.map((tier) => (
            <div key={tier.level} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-100">{tier.level}</h3>
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-sky-300">
                  {tier.version}
                </span>
              </div>
              <p className="mt-1 font-mono text-xs text-slate-400">{tier.stages}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{tier.summary}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
