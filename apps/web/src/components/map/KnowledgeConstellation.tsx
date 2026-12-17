'use client';

import { ArrowRight, BookOpen, Briefcase, CheckCircle2, Compass, Lightbulb, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { getAgentCraftDb } from '@/store/db';

export interface MapChapterNode {
  id: string;
  stage: number;
  order: number;
  title: string;
  href: string;
  masteryLevel: string;
  prerequisites: string[];
  caseIds: string[];
  quizId?: string;
}

export interface MapGlossaryRef {
  id: string;
  term: string;
  chapterId: string;
}

export interface MapCaseRef {
  id: string;
  title: string;
  stage: number;
}

const STAGE_LABELS = [
  'S0 启蒙',
  'S1 上下文',
  'S2 记忆RAG',
  'S3 MCP异步',
  'S4 Coding壳',
  'S5 评测进化',
  'S6 多Agent',
];

export function KnowledgeConstellation({
  chapters,
  glossaryRefs,
  caseRefs,
}: {
  chapters: MapChapterNode[];
  glossaryRefs: MapGlossaryRef[];
  caseRefs: MapCaseRef[];
}) {
  const [stageFilter, setStageFilter] = useState<number | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(chapters[0]?.id ?? 'ch-00-01');
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [weakQuizIds, setWeakQuizIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const db = getAgentCraftDb();
        const [prog, attempts] = await Promise.all([
          db.chapterProgress.toArray(),
          db.quizAttempts.toArray(),
        ]);
        if (!active) return;
        setCompletedIds(new Set(prog.filter((p) => p.status === 'completed').map((p) => p.chapterId)));
        setWeakQuizIds(new Set(attempts.filter((a) => a.score < 100).map((a) => a.quizId)));
      } catch {
        // stay graceful
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Deterministic 7-column layered galaxy layout (Stage 0 -> Stage 6 left-to-right)
  const positioned = useMemo(() => {
    const byStage = new Map<number, MapChapterNode[]>();
    for (const ch of chapters) {
      const list = byStage.get(ch.stage) ?? [];
      list.push(ch);
      byStage.set(ch.stage, list);
    }

    const coords = new Map<string, { x: number; y: number; node: MapChapterNode }>();
    for (let st = 0; st <= 6; st += 1) {
      const list = (byStage.get(st) ?? []).sort((a, b) => a.order - b.order);
      const x = 68 + st * 124;
      const gap = list.length > 1 ? 260 / (list.length - 1) : 0;
      list.forEach((ch, idx) => {
        const y = list.length === 1 ? 185 : 58 + idx * gap;
        coords.set(ch.id, { x, y, node: ch });
      });
    }
    return coords;
  }, [chapters]);

  const selected = positioned.get(selectedId)?.node ?? chapters[0];
  const downstreamChapters = useMemo(
    () => (selected ? chapters.filter((c) => c.prerequisites.includes(selected.id)) : []),
    [chapters, selected]
  );
  const prereqChapters = useMemo(
    () => (selected ? chapters.filter((c) => selected.prerequisites.includes(c.id)) : []),
    [chapters, selected]
  );
  const relatedGlossary = useMemo(
    () => (selected ? glossaryRefs.filter((g) => g.chapterId === selected.id) : []),
    [glossaryRefs, selected]
  );
  const relatedCases = useMemo(
    () => (selected ? caseRefs.filter((c) => selected.caseIds.includes(c.id)) : []),
    [caseRefs, selected]
  );

  const highlightIds = useMemo(() => {
    if (!selected) return new Set<string>();
    const s = new Set<string>([selected.id]);
    for (const p of selected.prerequisites) s.add(p);
    for (const d of downstreamChapters) s.add(d.id);
    return s;
  }, [selected, downstreamChapters]);

  if (!selected) return null;

  const allNodes = Array.from(positioned.values());

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left/Top: Interactive Galaxy SVG */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
            <Compass className="h-4 w-4" />
            31 章 AI Agent 全景知识星云图（点击任意星点点亮因果链）
          </span>
          <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              已掌握 ({completedIds.size})
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              错题待巩固
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
              选中/关联链路
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`rounded-md px-2.5 py-1 transition ${
              stageFilter === 'all'
                ? 'bg-sky-500 font-semibold text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            全景 7 阶段
          </button>
          {STAGE_LABELS.map((label, st) => (
            <button
              key={label}
              type="button"
              onClick={() => setStageFilter(st)}
              className={`rounded-md px-2 py-1 font-mono transition ${
                stageFilter === st
                  ? 'bg-sky-500 font-semibold text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="viz-dark-canvas overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/90 p-2">
          <svg
            viewBox="0 0 880 370"
            role="group"
            aria-label="AgentCraft 31 章知识星云依赖图谱"
            className="mx-auto h-auto w-full min-w-[660px]"
          >
            {/* Stage Column Headers */}
            {STAGE_LABELS.map((lbl, st) => (
              <g key={lbl}>
                <line
                  x1={68 + st * 124}
                  y1={28}
                  x2={68 + st * 124}
                  y2={350}
                  stroke="#1e293b"
                  strokeDasharray="3 4"
                />
                <text
                  x={68 + st * 124}
                  y={20}
                  textAnchor="middle"
                  fill={stageFilter === st ? '#38bdf8' : '#64748b'}
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {lbl}
                </text>
              </g>
            ))}

            {/* Prerequisite Edges */}
            {allNodes.flatMap(({ node, x: x2, y: y2 }) =>
              node.prerequisites.map((preId) => {
                const from = positioned.get(preId);
                if (!from) return null;
                const isChain =
                  (node.id === selected.id && selected.prerequisites.includes(preId)) ||
                  (preId === selected.id && downstreamChapters.some((d) => d.id === node.id));
                const dimmed =
                  stageFilter !== 'all' &&
                  node.stage !== stageFilter &&
                  from.node.stage !== stageFilter;
                return (
                  <path
                    key={`${preId}->${node.id}`}
                    d={`M ${from.x} ${from.y} C ${(from.x + x2) / 2} ${from.y}, ${(from.x + x2) / 2} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={isChain ? '#38bdf8' : '#334155'}
                    strokeWidth={isChain ? 2.4 : 1.1}
                    opacity={dimmed ? 0.15 : isChain ? 1 : 0.45}
                  />
                );
              })
            )}

            {/* Chapter Star Nodes */}
            {allNodes.map(({ node, x, y }) => {
              const isSelected = node.id === selected.id;
              const isLinked = highlightIds.has(node.id);
              const isDone = completedIds.has(node.id);
              const isWeak = Boolean(node.quizId && weakQuizIds.has(node.quizId));
              const dimmed = stageFilter !== 'all' && node.stage !== stageFilter;
              const fill = isDone ? '#10b981' : isWeak ? '#f59e0b' : isSelected ? '#38bdf8' : '#1e293b';
              const stroke = isSelected ? '#f8fafc' : isLinked ? '#38bdf8' : '#475569';
              const textFill = isDone || isWeak || isSelected ? '#0f172a' : '#f8fafc';

              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Ch ${node.stage}.${node.order} ${node.title}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                  className="cursor-pointer focus:outline-none"
                  opacity={dimmed ? 0.2 : 1}
                >
                  {isSelected && (
                    <circle cx={x} cy={y} r={22} fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.7" />
                  )}
                  <circle cx={x} cy={y} r={isSelected ? 15 : 12} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.5 : 1.5} />
                  <text
                    x={x}
                    y={y + 3.5}
                    textAnchor="middle"
                    fill={textFill}
                    fontSize="9"
                    fontWeight="700"
                  >
                    {node.stage}.{node.order}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Right: Selected Node Causal Chain Inspector */}
      <aside className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 text-xs lg:col-span-4">
        <div className="border-b border-slate-800 pb-3">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] text-sky-300">
              {selected.masteryLevel} · Ch {selected.stage}.{selected.order}
            </span>
            {completedIds.has(selected.id) && (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                已掌握
              </span>
            )}
          </div>
          <h2 className="mt-2 text-base font-bold text-slate-50">{selected.title}</h2>
          <Link
            href={selected.href}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
          >
            <BookOpen className="h-3.5 w-3.5" />
            进入本章交互工作台
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Upstream & Downstream */}
        <div className="space-y-2">
          <div className="font-semibold text-slate-200">前置知识依赖（先懂这些）：</div>
          {prereqChapters.length === 0 ? (
            <p className="text-[11px] text-slate-400">零基础起跑章节，无需前置知识！</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {prereqChapters.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedId(p.id)}
                  className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-sky-300 hover:border-sky-400"
                >
                  Ch {p.stage}.{p.order} · {p.title.slice(0, 14)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="font-semibold text-slate-200">学完解锁的后续章节：</div>
          {downstreamChapters.length === 0 ? (
            <p className="text-[11px] text-slate-400">已抵达本分支终局里程碑！</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {downstreamChapters.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setSelectedId(d.id)}
                  className="rounded border border-emerald-500/35 bg-emerald-950/20 px-2 py-1 text-[11px] text-emerald-200 hover:border-emerald-400"
                >
                  Ch {d.stage}.{d.order} · {d.title.slice(0, 14)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Linked Glossary Terms */}
        {relatedGlossary.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <div className="inline-flex items-center gap-1 font-semibold text-amber-300">
              <Lightbulb className="h-3.5 w-3.5" />
              本章核心大白话术语（{relatedGlossary.length}）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {relatedGlossary.map((g) => (
                <Link
                  key={g.id}
                  href={`/glossary#${g.id}`}
                  className="rounded border border-amber-500/30 bg-amber-950/20 px-2 py-0.5 text-[11px] text-amber-200 hover:border-amber-400"
                >
                  {g.term}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Linked Cases */}
        {relatedCases.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-800 pt-3">
            <div className="inline-flex items-center gap-1 font-semibold text-sky-300">
              <Briefcase className="h-3.5 w-3.5" />
              关联生产事故案例（{relatedCases.length}）
            </div>
            <div className="space-y-1">
              {relatedCases.map((c) => (
                <Link
                  key={c.id}
                  href={`/cases#${c.id}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-sky-500/40"
                >
                  <span className="truncate">{c.title}</span>
                  <Sparkles className="h-3 w-3 shrink-0 text-sky-400" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
