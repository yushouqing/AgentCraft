'use client';

import { ArrowRight, Calculator, Flame, GraduationCap, Sparkles } from 'lucide-react';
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
                  ? `继续进阶：你已掌握 ${completedCount}/${totalChapters} 章，试试活体沙盒或 FinOps 算账台`
                  : '三大全新交互体验场已就绪 · 零 Key 直接开练'}
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              动手拆解防线、测算真实云账单、挑战大厂架构面试与一键生成 .NET 9 企业模板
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
            href="/playground"
            className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 font-medium text-sky-200 hover:bg-sky-500/20"
          >
            <Sparkles className="h-3.5 w-3.5" />
            ShopPilot 活体沙盒
          </Link>
          <Link
            href="/finops"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-200 hover:bg-emerald-500/20"
          >
            <Calculator className="h-3.5 w-3.5" />
            FinOps 算账台
          </Link>
          <Link
            href="/interview"
            className="inline-flex items-center gap-1 rounded-lg border border-violet-500/35 bg-violet-500/10 px-3 py-1.5 font-medium text-violet-200 hover:bg-violet-500/20"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            模拟面试 & .NET 9 脚手架
          </Link>
        </div>
      </div>
    </section>
  );
}
