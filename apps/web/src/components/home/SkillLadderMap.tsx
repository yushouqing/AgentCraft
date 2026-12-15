'use client';

import { ArrowRight, CheckCircle2, Circle, Compass, FlaskConical, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { PROGRESS_UPDATED_EVENT } from '@/components/workbench/InteractiveSidebar';
import { getAgentCraftDb, type LearnerProfileRecord } from '@/store/db';

export interface SkillLadderStage {
  stage: number;
  tier: 'L1' | 'L2' | 'L3' | 'L4';
  title: string;
  plainGoal: string;
  shopPilotVersion: string;
  firstChapterHref: string;
  chapters: Array<{
    id: string;
    order: number;
    title: string;
    href: string;
    labId: string;
  }>;
}

const TRACK_LABEL: Record<LearnerProfileRecord['track'], string> = {
  beginner: 'L1 小白破冰路线',
  backend_csharp: 'L2 后端 / C# 工程师加速路线',
  agent_pro: 'L3–L4 架构专家冲刺路线',
};

const TIER_FILTERS: Array<{ key: 'all' | 'L1' | 'L2' | 'L3' | 'L4'; label: string; desc: string }> = [
  { key: 'all', label: '全部 7 阶段', desc: '0 → 专家完整全景' },
  { key: 'L1', label: 'L1 小白破冰期', desc: 'Stage 0–1 · 零基础起步与前缀缓存' },
  { key: 'L2', label: 'L2 工程入门期', desc: 'Stage 2–3 · 记忆 RAG、MCP 与安全门控' },
  { key: 'L3', label: 'L3 生产架构期', desc: 'Stage 4–5 · Coding 内核、沙盒与科学评测' },
  { key: 'L4', label: 'L4 专家前沿期', desc: 'Stage 6 · 多 Agent OS、快慢语音与 .NET 9 融合' },
];

export function SkillLadderMap({ stages }: { stages: SkillLadderStage[] }) {
  const [tierFilter, setTierFilter] = useState<'all' | 'L1' | 'L2' | 'L3' | 'L4'>('all');
  const [completedChapters, setCompletedChapters] = useState<Set<string>>(new Set());
  const [passedLabs, setPassedLabs] = useState<Set<string>>(new Set());
  const [profile, setProfile] = useState<LearnerProfileRecord | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const db = getAgentCraftDb();
        const [chs, labs, prof] = await Promise.all([
          db.chapterProgress.toArray(),
          db.labSubmissions.toArray(),
          db.learnerProfile.get('default'),
        ]);
        if (!active) return;
        setCompletedChapters(new Set(chs.filter((c) => c.status === 'completed').map((c) => c.chapterId)));
        setPassedLabs(
          new Set(
            labs
              .filter((l) => l.totalAssertions > 0 && l.passedAssertions === l.totalAssertions)
              .map((l) => l.labId)
          )
        );
        setProfile(prof ?? null);
      } catch {
        // graceful fallback
      }
    };
    void load();
    const onUpdated = () => void load();
    window.addEventListener(PROGRESS_UPDATED_EVENT, onUpdated);
    return () => {
      active = false;
      window.removeEventListener(PROGRESS_UPDATED_EVENT, onUpdated);
    };
  }, []);

  const recommendedChapter = profile
    ? stages.flatMap((s) => s.chapters).find((c) => c.id === profile.recommendedChapterId)
    : null;

  const visibleStages =
    tierFilter === 'all' ? stages : stages.filter((s) => s.tier === tierFilter);

  return (
    <section className="mt-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 text-lg font-semibold text-slate-100">
            <Compass className="h-5 w-5 text-sky-400" />
            四阶 7 阶段全景技能依赖树（实时同步本地进度）
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            按 L1 → L4 阶梯平滑爬坡：绿色对勾代表本章已掌握，烧瓶图标代表沙箱/收据已通关。
          </p>
        </div>

        {profile ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-500/35 bg-sky-950/25 px-3.5 py-2 text-xs">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            <span className="font-semibold text-sky-200">{TRACK_LABEL[profile.track]}</span>
            {recommendedChapter && (
              <Link
                href={recommendedChapter.href}
                className="inline-flex items-center gap-1 rounded bg-sky-500 px-2.5 py-0.5 font-semibold text-slate-950 hover:bg-sky-400"
              >
                去推荐起点
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
            <Link href="/diagnostic" className="text-[11px] text-slate-400 hover:text-sky-300">
              重测
            </Link>
          </div>
        ) : (
          <Link
            href="/diagnostic"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/25 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-950/45"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            不知道从哪开始？3 分钟能力摸底定制路线 →
          </Link>
        )}
      </div>

      {/* Unified L1-L4 Mastery Tier Filter Bar */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {TIER_FILTERS.map((t) => {
          const active = tierFilter === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTierFilter(t.key)}
              className={`rounded-xl border p-2.5 text-left transition ${
                active
                  ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                  : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-semibold">{t.label}</div>
              <div className="mt-0.5 text-[10px] text-slate-400">{t.desc}</div>
            </button>
          );
        })}
      </div>

      <div className="space-y-3">
        {visibleStages.map((st) => {
          const doneCount = st.chapters.filter((c) => completedChapters.has(c.id)).length;
          const labDoneCount = st.chapters.filter((c) => passedLabs.has(c.labId)).length;
          const pct = st.chapters.length > 0 ? Math.round((doneCount / st.chapters.length) * 100) : 0;
          const isWeak = profile?.weakStages.includes(st.stage) ?? false;

          return (
            <div
              key={st.stage}
              className={`rounded-xl border p-4 transition ${
                isWeak
                  ? 'border-amber-500/45 bg-amber-950/10'
                  : 'border-slate-800 bg-slate-900/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                    {st.tier} · Stage {st.stage}
                  </span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                    {st.shopPilotVersion}
                  </span>
                  {isWeak && (
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      摸底建议重点补强
                    </span>
                  )}
                  <Link
                    href={st.firstChapterHref}
                    className="text-sm font-semibold text-slate-100 hover:text-sky-300"
                  >
                    {st.title}
                  </Link>
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-slate-400">
                  <span>
                    章节 {doneCount}/{st.chapters.length}
                  </span>
                  <span>
                    实验 {labDoneCount}/{st.chapters.length}
                  </span>
                  <span className="text-sky-300">{pct}%</span>
                </div>
              </div>

              <p className="mt-1.5 text-xs text-slate-400">{st.plainGoal}</p>

              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {st.chapters.map((ch) => {
                  const done = completedChapters.has(ch.id);
                  const labPassed = passedLabs.has(ch.labId);
                  const isRec = profile?.recommendedChapterId === ch.id;
                  return (
                    <Link
                      key={ch.id}
                      href={ch.href}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] transition ${
                        isRec
                          ? 'border-sky-400 bg-sky-500/20 text-sky-100'
                          : done
                            ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200 hover:border-emerald-400'
                            : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-sky-500/50 hover:text-sky-200'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="h-3 w-3 shrink-0 text-slate-600" />
                      )}
                      <span className="font-mono text-[10px] text-slate-400">
                        {st.stage}.{ch.order}
                      </span>
                      <span>{ch.title}</span>
                      {labPassed && (
                        <FlaskConical
                          className="h-3 w-3 shrink-0 text-sky-400"
                          aria-label="实验已通关"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
