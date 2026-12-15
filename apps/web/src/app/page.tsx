import { cases, chapters, extensions, glossary } from '#site/content';
import { ArrowRight, Briefcase, Compass, Cpu, Flame, Layers, Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { DailyMicroReviewCard } from '@/components/home/DailyMicroReviewCard';
import { ResumeLearningBanner } from '@/components/home/ResumeLearningBanner';
import { SkillLadderMap, type SkillLadderStage } from '@/components/home/SkillLadderMap';

const STAGE_META: Array<{
  stage: number;
  tier: 'L1' | 'L2' | 'L3' | 'L4';
  title: string;
  shopPilotVersion: string;
  plainGoal: string;
}> = [
  {
    stage: 0,
    tier: 'L1',
    title: 'Stage 0 · 零基础启蒙与首个 Agent',
    shopPilotVersion: 'ShopPilot v0.1',
    plainGoal: '彻底听懂大模型怎么“思考”和“调工具”，用熟悉的 C# 思维写出第一个绝不胡编订单号的查单助手。',
  },
  {
    stage: 1,
    tier: 'L1',
    title: 'Stage 1 · 上下文工程与提示系统',
    shopPilotVersion: 'ShopPilot v0.2',
    plainGoal: '学会“省 75% API 账单”的前缀缓存铁律、防黑客备注注入，以及对话变长后如何压缩不丢重点。',
  },
  {
    stage: 2,
    tier: 'L2',
    title: 'Stage 2 · 长期记忆与混合 RAG',
    shopPilotVersion: 'ShopPilot v0.3',
    plainGoal: '让 Agent 像人类一样记住老客户、用代码精确算清年度退款账本，并能从海量文档里精准翻出条款。',
  },
  {
    stage: 3,
    tier: 'L2',
    title: 'Stage 3 · 工具生态、MCP 与异步架构',
    shopPilotVersion: 'ShopPilot v0.4',
    plainGoal: '接入标准 MCP 工具生态不爆 Token，给高危写操作装上“冷面审计员（Sidecar）”并优雅处理用户中途打断。',
  },
  {
    stage: 4,
    tier: 'L3',
    title: 'Stage 4 · Coding 内核与 Harness 工程',
    shopPilotVersion: 'ShopPilot v0.5',
    plainGoal: '赋予 Agent 7 把通用工具自主排查故障，搭起 AST 安全沙盒、四层熔断器与服务端真值防资损防线。',
  },
  {
    stage: 5,
    tier: 'L3',
    title: 'Stage 5 · 科学评估与持续进化',
    shopPilotVersion: 'ShopPilot v0.6',
    plainGoal: '告别“拍脑袋上线”：用统计学戳破假提升、用全链路 X 光定位成本瓶颈，让 Agent 在红线保护下安全自我进化。',
  },
  {
    stage: 6,
    tier: 'L4',
    title: 'Stage 6 · 多 Agent、多模态与后训练',
    shopPilotVersion: 'ShopPilot v1.0',
    plainGoal: '掌握操作系统级多 Agent 协作、180ms 快慢解耦语音交互、微调后训练与 C# .NET 9 企业中台终局融合。',
  },
];

export default function HomePage() {
  const sortedChapters = [...chapters].sort((a, b) => a.stage - b.stage || a.order - b.order);
  const glossaryCount = glossary[0]?.terms.length ?? 0;

  const ladderStages: SkillLadderStage[] = STAGE_META.map((meta) => {
    const stageChapters = sortedChapters.filter((c) => c.stage === meta.stage);
    const first = stageChapters[0];
    return {
      stage: meta.stage,
      tier: meta.tier,
      title: meta.title,
      plainGoal: meta.plainGoal,
      shopPilotVersion: meta.shopPilotVersion,
      firstChapterHref: first ? `/learn/${first.stageSlug}/${first.id}` : '/learn/stage-00/ch-00-01',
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
    <main className="mx-auto max-w-6xl px-6 py-10">
      <ResumeLearningBanner chapters={resumeLookup} />

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-7 lg:p-9">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
          <Cpu className="h-3.5 w-3.5" />
          面向 C# 软件工程师 · 全 31 章零 Key 浏览器实操 · 专业词大白话护航
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-50 sm:text-4xl">
          从 0 基础小白到 AI Agent 专家的工程养成之路
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          用你最熟悉的 C# 架构思维切入主流 Python Agent 工程体系。全站沿{' '}
          <span className="font-mono text-sky-300">ShopPilot v0.1 → v1.0</span>{' '}
          一条真实业务主线逐步演化，完整覆盖{' '}
          <span className="font-mono text-emerald-300">{chapters.length} 章</span> ·{' '}
          <span className="font-mono text-amber-300">{cases.length} 例原创案例</span> ·{' '}
          <span className="font-mono text-violet-300">{extensions.length} 篇 L1/L2/L3 三阶延伸</span> ·{' '}
          <span className="font-mono text-sky-300">{glossaryCount} 条大白话术语</span>。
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
            className="inline-flex items-center gap-2 rounded-lg border border-sky-500/40 bg-sky-950/30 px-5 py-2.5 text-sm font-medium text-sky-200 hover:bg-sky-950/60"
          >
            开始 Stage 0 第一课
          </Link>
        </div>

        {/* Focused 4-Card Core Hub Strip */}
        <div className="mt-6 grid grid-cols-1 gap-2.5 border-t border-slate-800/80 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/glossary"
            className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-3 text-xs transition hover:border-amber-400"
          >
            <div className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
              <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
              小白术语大白话词典（{glossaryCount} 词）
            </div>
            <p className="mt-1 text-[11px] text-slate-400">KV Cache、MCP、RRF 等专业词一秒说人话 + C# 类比</p>
          </Link>
          <Link
            href="/shoppilot"
            className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3 text-xs transition hover:border-emerald-400"
          >
            <div className="inline-flex items-center gap-1.5 font-semibold text-emerald-200">
              <Layers className="h-3.5 w-3.5 text-emerald-300" />
              ShopPilot v0.1 → v1.0 演化图
            </div>
            <p className="mt-1 text-[11px] text-slate-400">拖动版本滑块看交互式 SVG 数据流与 KPI 跃迁</p>
          </Link>
          <Link
            href="/drills"
            className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-3 text-xs transition hover:border-rose-400"
          >
            <div className="inline-flex items-center gap-1.5 font-semibold text-rose-200">
              <Flame className="h-3.5 w-3.5 text-rose-300" />
              On-Call 排障 & ADR 沙盘
            </div>
            <p className="mt-1 text-[11px] text-slate-400">7 场凌晨报警排障 + 7 场架构拍板 3 个月后果模拟</p>
          </Link>
          <Link
            href="/cases"
            className="rounded-xl border border-slate-700 bg-slate-950/60 p-3 text-xs transition hover:border-sky-400"
          >
            <div className="inline-flex items-center gap-1.5 font-semibold text-slate-100">
              <Briefcase className="h-3.5 w-3.5 text-sky-400" />
              {cases.length} 例生产案例与代码对照
            </div>
            <p className="mt-1 text-[11px] text-slate-400">全量反模式 vs 生产修复代码对比与量化收益</p>
          </Link>
        </div>
      </section>

      <DailyMicroReviewCard totalChapters={chapters.length} />

      <SkillLadderMap stages={ladderStages} />
    </main>
  );
}
