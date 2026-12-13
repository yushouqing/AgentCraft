import { cases, chapters, extensions, glossary } from '#site/content';
import { ArrowRight, BookOpen, Briefcase, Compass, Cpu, Layers, Lightbulb, Radar, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { ResumeLearningBanner } from '@/components/home/ResumeLearningBanner';
import { SkillLadderMap, type SkillLadderStage } from '@/components/home/SkillLadderMap';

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

const STAGE_META: Array<{
  stage: number;
  tier: 'L1' | 'L2' | 'L3' | 'L4';
  title: string;
  badge: string;
  shopPilotVersion: string;
  plainGoal: string;
  focus: string;
}> = [
  {
    stage: 0,
    tier: 'L1',
    title: 'Stage 0 · 零基础启蒙与首个 Agent',
    badge: 'L1',
    shopPilotVersion: 'ShopPilot v0.1',
    plainGoal: '彻底听懂大模型怎么“思考”和“调工具”，用熟悉的 C# 思维写出第一个绝不胡编订单号的查单助手。',
    focus: 'Token 直觉 · C#→Python 20% · 30行 ReAct · 选型谱系',
  },
  {
    stage: 1,
    tier: 'L1',
    title: 'Stage 1 · 上下文工程与提示系统',
    badge: 'L1→L2',
    shopPilotVersion: 'ShopPilot v0.2',
    plainGoal: '学会“省 75% API 账单”的前缀缓存铁律、防黑客备注注入，以及对话变长后如何压缩不丢重点。',
    focus: 'KV Cache 诊所 · 状态栏 · Skills · 五层压缩与隔离',
  },
  {
    stage: 2,
    tier: 'L2',
    title: 'Stage 2 · 长期记忆与混合 RAG',
    badge: 'L2',
    shopPilotVersion: 'ShopPilot v0.3',
    plainGoal: '让 Agent 像人类一样记住老客户、用代码精确算清年度退款账本，并能从海量文档里精准翻出条款。',
    focus: 'Advanced JSON Cards · User as Code WAL · Contextual RAG · PII 脱敏',
  },
  {
    stage: 3,
    tier: 'L2',
    title: 'Stage 3 · 工具生态、MCP 与异步架构',
    badge: 'L2',
    shopPilotVersion: 'ShopPilot v0.4',
    plainGoal: '接入标准 MCP 工具生态不爆 Token，给高危写操作装上“冷面审计员（Sidecar）”并优雅处理用户中途打断。',
    focus: 'ACI 防呆 · MCP 按需发现 · Sidecar 隔离 · 异步中断修复',
  },
  {
    stage: 4,
    tier: 'L3',
    title: 'Stage 4 · Coding 内核与 Harness 工程',
    badge: 'L3',
    shopPilotVersion: 'ShopPilot v0.5',
    plainGoal: '赋予 Agent 7 把通用工具自主排查故障，搭起 AST 安全沙盒、四层熔断器与服务端真值防资损防线。',
    focus: '7工具内核 · 四层故障熔断 · Shell AST 沙盒 · SQL Artifact / A2UI',
  },
  {
    stage: 5,
    tier: 'L3',
    title: 'Stage 5 · 科学评估与持续进化',
    badge: 'L3',
    shopPilotVersion: 'ShopPilot v0.6',
    plainGoal: '告别“拍脑袋上线”：用统计学戳破假提升、用全链路 X 光定位成本瓶颈，让 Agent 在红线保护下安全自我进化。',
    focus: 'Pass^k & McNemar · Judge 去偏校准 · OTel · 不可自改 TCB 进化',
  },
  {
    stage: 6,
    tier: 'L4',
    title: 'Stage 6 · 多 Agent、多模态与后训练',
    badge: 'L4',
    shopPilotVersion: 'ShopPilot v1.0',
    plainGoal: '掌握操作系统级多 Agent 协作、180ms 快慢解耦语音交互、微调后训练与 C# .NET 9 企业中台终局融合。',
    focus: 'OS 同构 VFS · A2A & .NET 9 · 快慢语音 · RLVR · Capstone 6 毕业',
  },
];

export default function HomePage() {
  const sortedChapters = [...chapters].sort((a, b) => a.stage - b.stage || a.order - b.order);
  const glossaryCount = glossary[0]?.terms.length ?? 0;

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

  const ladderStages: SkillLadderStage[] = STAGE_META.map((meta) => {
    const stageChapters = sortedChapters.filter((c) => c.stage === meta.stage);
    return {
      stage: meta.stage,
      tier: meta.tier,
      title: meta.title,
      plainGoal: meta.plainGoal,
      shopPilotVersion: meta.shopPilotVersion,
      chapters: stageChapters.map((c) => ({
        id: c.id,
        order: c.order,
        title: c.title,
        href: `/learn/${c.stageSlug}/${c.id}`,
        labId: c.labIds[0] ?? c.id.replace(/^ch-/, 'lab-'),
      })),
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
          面向 C# 软件工程师 · 零 Key 浏览器实操 · 全站专业词大白话护航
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
          <span className="font-mono text-violet-300">{extensions.length} 篇 L1/L2/L3 三阶延伸</span> ·{' '}
          <span className="font-mono text-sky-300">{glossaryCount} 条大白话术语词典</span>。
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/diagnostic"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Compass className="h-4 w-4" />
            3 分钟能力摸底 · 定制路线
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/learn/stage-00/ch-00-01"
            className="inline-flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-950/30 px-4 py-2.5 text-sm font-medium text-sky-200 hover:bg-sky-950/60"
          >
            开始 Stage 0 第一课
          </Link>
          <Link
            href="/glossary"
            className="inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-950/20 px-4 py-2.5 text-sm font-medium text-amber-200 hover:bg-amber-950/40"
          >
            <Lightbulb className="h-4 w-4 text-amber-300" />
            小白术语大白话词典（{glossaryCount} 词）
          </Link>
          <Link
            href="/shoppilot"
            className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/20 px-4 py-2.5 text-sm font-medium text-emerald-200 hover:bg-emerald-950/40"
          >
            <Layers className="h-4 w-4 text-emerald-300" />
            ShopPilot v0.1 → v1.0 演化图
          </Link>
          <Link
            href="/drills"
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-950/20 px-4 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-950/40"
          >
            <ShieldCheck className="h-4 w-4 text-rose-300" />
            On-Call 排障 & ADR 沙盘
          </Link>
          <Link
            href="/cases"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Briefcase className="h-4 w-4 text-amber-400" />
            45 例生产案例库
          </Link>
          <Link
            href="/tech-radar"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/60 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            <Radar className="h-4 w-4 text-violet-400" />
            技术雷达
          </Link>
        </div>
      </section>

      <SkillLadderMap stages={ladderStages} />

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
