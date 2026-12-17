'use client';

import { Activity, ArrowRight, BarChart3, Compass, Cpu, Flame, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getAgentCraftDb } from '@/store/db';

export function DailyMicroReviewCard({ totalChapters = 31 }: { totalChapters?: number }) {
  const [dueCount, setDueCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const db = getAgentCraftDb();
        const [chapters, cards] = await Promise.all([
          db.chapterProgress.toArray(),
          db.reviewCards.toArray(),
        ]);
        if (!active) return;
        const nowIso = new Date().toISOString();
        setCompletedCount(chapters.filter((c) => c.status === 'completed').length);
        setDueCount(cards.filter((c) => c.nextReviewAt <= nowIso).length);
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/65 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
            <Flame className="h-4 w-4" />
          </div>
          <div>
            <div className="font-semibold text-slate-100">
              {dueCount > 0
                ? `今日 3 分钟微复习：有 ${dueCount} 张到期闪卡待巩固（已掌握 ${completedCount}/${totalChapters} 章）`
                : completedCount > 0
                  ? `AgentCraft 5.0 工程实验室已就绪（你已掌握 ${completedCount}/${totalChapters} 章）`
                  : 'AgentCraft 5.0 · 浏览器里的微型 AI Agent IDE & 实验室'}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              可视化编排编译 Python/C#、Trace 黑匣子抓真凶、30 题 McNemar 门禁与 31 章知识星云全量开放
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dueCount > 0 && (
            <Link
              href="/progress"
              className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-slate-950 hover:bg-amber-300"
            >
              立即速刷（{dueCount}）
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <Link
            href="/studio"
            className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-200 hover:bg-sky-500/25"
          >
            <Cpu className="h-3.5 w-3.5" />
            Flow Studio 编排编译
          </Link>
          <Link
            href="/debugger"
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 font-medium text-rose-200 hover:bg-rose-500/20"
          >
            <Activity className="h-3.5 w-3.5" />
            黑匣子排障器
          </Link>
          <Link
            href="/eval-arena"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            30 题 A/B 竞技场
          </Link>
          <Link
            href="/map"
            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 font-medium text-amber-200 hover:bg-amber-500/20"
          >
            <Compass className="h-3.5 w-3.5" />
            知识星云 & 代码解剖
          </Link>
          <Link
            href="/playground"
            className="inline-flex items-center gap-1 rounded-lg border border-violet-500/35 bg-violet-500/10 px-3 py-1.5 font-medium text-violet-200 hover:bg-violet-500/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            活体沙盒
          </Link>
        </div>
      </div>
    </section>
  );
}
