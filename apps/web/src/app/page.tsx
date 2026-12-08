import { cases, chapters, extensions } from '#site/content';
import { ArrowRight, BookOpen, Briefcase, Cpu, Layers, Radar, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { ResumeLearningBanner } from '@/components/home/ResumeLearningBanner';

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

const STAGE_META: Array<{ stage: number; title: string; badge: string; focus: string }> = [
  { stage: 0, title: 'Stage 0 · 零基础启蒙与首个 Agent', badge: 'L1', focus: 'Token 直觉 · C#→Python 20% · 30行 ReAct · 选型谱系' },
  { stage: 1, title: 'Stage 1 · 上下文工程与提示系统', badge: 'L1→L2', focus: 'KV Cache 诊所 · 状态栏 · Skills · 五层压缩与隔离' },
  { stage: 2, title: 'Stage 2 · 长期记忆与混合 RAG', badge: 'L2', focus: 'Advanced JSON Cards · User as Code WAL · Contextual RAG · PII 脱敏' },
  { stage: 3, title: 'Stage 3 · 工具生态、MCP 与异步架构', badge: 'L2', focus: 'ACI 防呆 · MCP 按需发现 · Sidecar 隔离 · 异步中断修复' },
  { stage: 4, title: 'Stage 4 · Coding 内核与 Harness 工程', badge: 'L3', focus: '7工具内核 · 四层故障熔断 · Shell AST 沙盒 · SQL Artifact / A2UI' },
  { stage: 5, title: 'Stage 5 · 科学评估与持续进化', badge: 'L3', focus: 'Pass^k & McNemar · Judge 去偏校准 · OTel · 不可自改 TCB 进化' },
  { stage: 6, title: 'Stage 6 · 多 Agent、多模态与后训练', badge: 'L4', focus: 'OS 同构 VFS · A2A & .NET 9 · 快慢语音 · RLVR · Capstone 6 毕业' },
];

export default function HomePage() {
  const sortedChapters = [...chapters].sort((a, b) => a.stage - b.stage || a.order - b.order);

  const stageCards = STAGE_META.map((meta) => {
    const stageChapters = sortedChapters.filter((c) => c.stage === meta.stage);
    const stageCases = cases.filter((c) => c.stage === meta.stage);
    const first = stageChapters[0];
    return {
      ...meta,
      chapterCount: stageChapters.length,
      caseCount: stageCases.length,
      href: first ? `/learn/${first.stageSlug}/${first.id}` : '/learn/stage-00/ch-00-01',
    };
  });

  const resumeLookup = sortedChapters.map((c) => ({
    id: c.id,
    stageSlug: c.stageSlug,
    stage: c.stage,
    order: c.order,
    title: c.title,
  }));

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <ResumeLearningBanner chapters={resumeLookup} />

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
          一条真实业务主线逐步演化，已完整覆盖{' '}
          <span className="font-mono text-emerald-300">{chapters.length} 章</span> ·{' '}
          <span className="font-mono text-amber-300">{cases.length} 例原创案例</span> ·{' '}
          <span className="font-mono text-violet-300">{extensions.length} 篇 L1/L2/L3 三阶延伸</span>。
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
            href="/cases"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Briefcase className="h-4 w-4 text-amber-400" />
            浏览 45 例生产案例与 ShopPilot 演进
          </Link>
          <Link
            href="/tech-radar"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Radar className="h-4 w-4 text-violet-400" />
            浏览 2026+ 技术雷达
          </Link>
          <Link
            href="/progress"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            7 维能力雷达与收据同步
          </Link>
        </div>
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-slate-100">
            <Layers className="h-5 w-5 text-sky-400" />
            四阶平滑爬坡路线图（7 阶段 · 31 章 · 45 原创案例 · 32 项实战实验室）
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

      <section className="mt-10">
        <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-slate-100">
          <BookOpen className="h-5 w-5 text-amber-400" />
          7 阶段全景课程直达入口
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {stageCards.map((card) => (
            <Link
              key={card.stage}
              href={card.href}
              className="group rounded-xl border border-slate-800 bg-slate-900/50 p-4 transition hover:border-sky-500/50 hover:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                  {card.badge}
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {card.chapterCount} 章 · {card.caseCount} 案例
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-slate-100 group-hover:text-sky-300">
                {card.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{card.focus}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
