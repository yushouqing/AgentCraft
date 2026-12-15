'use client';

import { ArrowRight, Brain, CheckCircle2, Eye, PlusCircle, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import { isCardDue, scheduleSm2Review, type Sm2Rating } from '@/lib/review/sm2';
import { getAgentCraftDb, type ReviewCardRecord } from '@/store/db';

export interface GlossarySeedCard {
  id: string;
  term: string;
  stage: number;
  plainExplain: string;
  csharpAnalogy: string;
  chapterHref: string;
}

const EMPTY_SEEDS: GlossarySeedCard[] = [];

export function Sm2ReviewQueue({
  cards,
  glossarySeeds = EMPTY_SEEDS,
  onUpdated,
}: {
  cards: ReviewCardRecord[];
  glossarySeeds?: GlossarySeedCard[];
  onUpdated: () => Promise<void>;
}) {
  const mountedRef = useRef(true);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dueCards = useMemo(() => {
    const now = new Date();
    return cards
      .filter((c) => isCardDue(c, now))
      .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt));
  }, [cards]);

  const current = dueCards[0] ?? null;

  useEffect(() => {
    setRevealed(false);
  }, [current?.cardId]);

  const unseededCount = useMemo(() => {
    const existingIds = new Set(cards.map((c) => c.cardId));
    return glossarySeeds.filter((s) => !existingIds.has(`glossary:${s.id}`)).length;
  }, [cards, glossarySeeds]);

  const handleRate = async (rating: Sm2Rating) => {
    if (!current || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const updated = scheduleSm2Review(current, rating);
      await getAgentCraftDb().reviewCards.put(updated);
      if (mountedRef.current) setRevealed(false);
      await onUpdated();
    } catch {
      if (mountedRef.current) setNotice('保存复习记录失败，请检查浏览器本地存储权限。');
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  const handleSeedGlossary = async () => {
    if (unseededCount === 0 || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const db = getAgentCraftDb();
      const existingIds = new Set(cards.map((c) => c.cardId));
      const now = new Date().toISOString();
      const toInsert: ReviewCardRecord[] = [];
      for (const seed of glossarySeeds) {
        const cardId = `glossary:${seed.id}`;
        if (existingIds.has(cardId)) continue;
        toInsert.push({
          cardId,
          sourceKind: 'glossary',
          stage: seed.stage,
          prompt: `用大白话解释专业词：${seed.term} 是什么？有什么 C# 类比？`,
          answer: seed.plainExplain,
          explanation: `C# 类比：${seed.csharpAnalogy}`,
          chapterHref: seed.chapterHref,
          easeFactor: 2.5,
          intervalDays: 1,
          repetitions: 0,
          nextReviewAt: now,
          updatedAt: now,
        });
        if (toInsert.length >= 5) break;
      }
      if (toInsert.length > 0) {
        await db.reviewCards.bulkPut(toInsert);
        await onUpdated();
      }
    } catch {
      if (mountedRef.current) setNotice('加入术语闪卡失败，请检查浏览器本地存储权限。');
    } finally {
      if (mountedRef.current) setSaving(false);
    }
  };

  const nextDays1 = current ? scheduleSm2Review(current, 1).intervalDays : 1;
  const nextDays3 = current ? scheduleSm2Review(current, 3).intervalDays : 2;
  const nextDays5 = current ? scheduleSm2Review(current, 5).intervalDays : 4;

  return (
    <section className="rounded-xl border border-violet-500/35 bg-slate-900/70 p-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-violet-200">
            <Brain className="h-4 w-4 text-violet-400" />
            SM-2 科学间隔复习队列（对抗遗忘曲线 · 每天 3 分钟）
            {dueCards.length > 0 && (
              <span className="rounded-full bg-violet-500/20 px-2 py-0.5 font-mono text-[11px] text-violet-200">
                今日待复习 {dueCards.length} 张
              </span>
            )}
          </h2>
          <p className="mt-1 text-[11px] text-slate-400">
            大白话说明：答错的章节题、排障题与核心术语闪卡会按遗忘曲线动态排期提醒复习，把“看懂了”练成长期肌肉记忆。
          </p>
        </div>

        {glossarySeeds.length > 0 && (
          <button
            type="button"
            disabled={saving || unseededCount === 0}
            onClick={() => void handleSeedGlossary()}
            className="inline-flex items-center gap-1.5 rounded-md border border-violet-500/40 bg-violet-950/30 px-3 py-1.5 text-[11px] font-medium text-violet-200 hover:bg-violet-950/60 disabled:opacity-40"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            {unseededCount === 0
              ? '全部术语闪卡已入队'
              : `加入 ${Math.min(5, unseededCount)} 张大白话术语闪卡`}
          </button>
        )}
      </div>

      {notice && (
        <div className="mt-2 rounded border border-rose-500/35 bg-rose-950/25 px-3 py-1.5 text-[11px] text-rose-200">
          {notice}
        </div>
      )}

      {current ? (
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-sky-300">
              Stage {current.stage} ·{' '}
              {current.sourceKind === 'glossary'
                ? '术语闪卡'
                : current.sourceKind === 'incident'
                  ? '生产排障复盘'
                  : '错题巩固'}
            </span>
            <Link href={current.chapterHref} className="inline-flex items-center gap-1 text-sky-300 hover:underline">
              回原章节复习
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <p className="mt-2.5 text-sm font-semibold leading-relaxed text-slate-100">
            <InlineCodeText text={current.prompt} />
          </p>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-4 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Eye className="h-3.5 w-3.5" />
              先在心里想 3 秒，再点我看大白话答案
            </button>
          ) : (
            <div className="mt-3 space-y-3">
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/20 p-3 text-emerald-100">
                <div className="font-semibold text-emerald-300">标准答案 / 大白话精解：</div>
                <p className="mt-1 leading-relaxed">
                  <InlineCodeText text={current.answer} />
                </p>
                {current.explanation && (
                  <p className="mt-1.5 text-[11px] text-slate-300">
                    <InlineCodeText text={current.explanation} />
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-400">自评掌握度（自动安排下次复习时间）：</span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleRate(1)}
                  className="rounded-md border border-rose-500/40 bg-rose-950/30 px-3 py-1.5 font-medium text-rose-200 hover:bg-rose-950/60 disabled:opacity-40"
                >
                  完全忘记（{nextDays1} 天后重练）
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleRate(3)}
                  className="rounded-md border border-amber-500/40 bg-amber-950/30 px-3 py-1.5 font-medium text-amber-200 hover:bg-amber-950/60 disabled:opacity-40"
                >
                  有印象但模糊（{nextDays3} 天后巩固）
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleRate(5)}
                  className="rounded-md bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
                >
                  秒答掌握（{nextDays5} 天后再复习）
                </button>
              </div>
            </div>
          )}
        </div>
      ) : cards.length > 0 ? (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/25 bg-emerald-950/20 px-3.5 py-2.5 text-[11px] text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          今日待复习队列已全部清零！当前共追踪 {cards.length} 张记忆卡片，系统会在到期日自动提醒你复习。
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-[11px] text-slate-400">
          <Sparkles className="h-4 w-4 shrink-0 text-violet-400" />
          当前复习队列为空：你可以点右上角「加入大白话术语闪卡」马上开练，或去完成章节测验/排障演练自动入队。
        </div>
      )}
    </section>
  );
}
