import { chapters, drills } from '#site/content';
import { Flame } from 'lucide-react';
import type { Metadata } from 'next';
import {
  DrillsArena,
  type AdrDrillView,
  type IncidentDrillView,
} from '@/components/drills/DrillsArena';

export const metadata: Metadata = {
  title: 'On-Call 生产排障与高级架构决策沙盘（ADR）',
  description: '7 场真实生产故障应急排障演练 + 7 场企业架构权衡 ADR 沙盘，用大白话+真实监控日志锤炼高级 AI Agent 架构师硬实力。',
};

export default function DrillsPage() {
  const bundle = drills[0];
  const chById = new Map(chapters.map((c) => [c.id, c]));

  const incidents: IncidentDrillView[] = (bundle?.incidents ?? []).map((inc) => {
    const ch = chById.get(inc.chapterId);
    return {
      ...inc,
      chapterHref: ch ? `/learn/${ch.stageSlug}/${ch.id}` : '/learn/stage-00/ch-00-01',
      chapterLabel: ch ? `Ch ${ch.stage}.${ch.order} ${ch.title}` : `Stage ${inc.stage}`,
    };
  });

  const adrs: AdrDrillView[] = (bundle?.adrs ?? []).map((adr) => {
    const ch = chById.get(adr.chapterId);
    return {
      ...adr,
      chapterHref: ch ? `/learn/${ch.stageSlug}/${ch.id}` : '/learn/stage-00/ch-00-01',
      chapterLabel: ch ? `Ch ${ch.stage}.${ch.order} ${ch.title}` : `Stage ${adr.stage}`,
    };
  });

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-medium text-rose-300">
          <Flame className="h-3.5 w-3.5" />
          从“会写代码”跃迁到“能扛生产事故 & 会做架构拍板”
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-50">
          On-Call 生产排障演练场 & 架构决策沙盘（ADR）
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
          每场演练都配有大白话情景导读与真实线上监控日志：既能让小白直观理解“为什么生产环境会出这些坑”，又能锤炼高级工程师在预算、安全与延迟约束下做架构取舍的真功夫。
        </p>
      </header>

      <DrillsArena incidents={incidents} adrs={adrs} />
    </main>
  );
}
