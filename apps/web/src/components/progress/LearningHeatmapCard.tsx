'use client';

import { CalendarDays, Flame } from 'lucide-react';
import { useEffect, useState } from 'react';

export interface HeatmapDay {
  date: string;
  count: number;
}

export function buildHeatmapDays(timestamps: string[], totalDays = 91, nowDate = new Date()): {
  days: HeatmapDay[];
  activeDays: number;
  streak: number;
} {
  const counts = new Map<string, number>();
  for (const ts of timestamps) {
    if (!ts || typeof ts !== 'string') continue;
    const day = ts.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(day)) {
      counts.set(day, (counts.get(day) ?? 0) + 1);
    }
  }

  const days: HeatmapDay[] = [];
  const base = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate()));
  for (let i = totalDays - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, count: counts.get(iso) ?? 0 });
  }

  const activeDays = days.filter((d) => d.count > 0).length;
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].count > 0) {
      streak += 1;
    } else if (i === days.length - 1) {
      // allow today not yet studied if yesterday was active
      continue;
    } else {
      break;
    }
  }

  return { days, activeDays, streak };
}

export function LearningHeatmapCard({ timestamps }: { timestamps: string[] }) {
  const [summary, setSummary] = useState<{ days: HeatmapDay[]; activeDays: number; streak: number } | null>(null);

  useEffect(() => {
    setSummary(buildHeatmapDays(timestamps, 91));
  }, [timestamps]);

  const cellColor = (count: number) => {
    if (count === 0) return 'bg-slate-800/80';
    if (count === 1) return 'bg-emerald-900';
    if (count <= 3) return 'bg-emerald-600';
    return 'bg-emerald-400';
  };

  return (
    <section
      aria-label="近 90 天学习活跃度热力图"
      className="print:hidden rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-100">
          <CalendarDays className="h-4 w-4 text-emerald-400" />
          近 90 天学习活跃度热力图与连续打卡
        </h2>
        <div className="flex items-center gap-3 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            连续学习 {summary?.streak ?? 0} 天
          </span>
          <span className="text-emerald-300">累计活跃 {summary?.activeDays ?? 0} 天</span>
        </div>
      </div>

      <p className="mt-1 text-[11px] text-slate-400">
        每完成 1 次章节学习、实验通关、自测、排障演练或 SM-2 闪卡复习都会点亮当日方块，养成每天 15 分钟精进习惯。
      </p>

      <div className="mt-3 overflow-x-auto pb-1">
        <div className="grid min-w-[420px] grid-flow-col grid-rows-7 gap-1">
          {(summary?.days ?? Array.from({ length: 91 }, (_, i) => ({ date: `d-${i}`, count: 0 }))).map(
            (d) => (
              <div
                key={d.date}
                title={summary ? `${d.date}：${d.count} 次学习记录` : undefined}
                className={`h-3 w-3 rounded-[3px] ${cellColor(d.count)}`}
              />
            )
          )}
        </div>
      </div>
    </section>
  );
}
