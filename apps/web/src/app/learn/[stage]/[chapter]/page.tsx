import { cases, chapters, extensions, quizzes } from '#site/content';
import { Award } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChapterLabClient } from '@/components/workbench/ChapterLabClient';
import { ChapterQuizClient } from '@/components/workbench/ChapterQuizClient';
import { ChapterT3LabClient } from '@/components/workbench/ChapterT3LabClient';
import { CSharpAnalogyCard } from '@/components/workbench/CSharpAnalogyCard';
import { ExtensionHub } from '@/components/workbench/ExtensionHub';
import { MaturityBadge } from '@/components/workbench/MaturityBadge';
import { WorkbenchShell } from '@/components/workbench/WorkbenchShell';
import { EvalStatsSandbox } from '@/components/xray/EvalStatsSandbox';
import { MultiAgentTopologyVisualizer } from '@/components/xray/MultiAgentTopologyVisualizer';
import { TokenTemperatureSimulator } from '@/components/xray/TokenTemperatureSimulator';

const STAGE_TITLES: Record<number, string> = {
  0: 'Stage 0 · 零基础启蒙与首个 Agent',
  1: 'Stage 1 · 上下文工程与提示系统',
  2: 'Stage 2 · 长期记忆与混合 RAG',
  3: 'Stage 3 · 工具生态、MCP 与异步架构',
  4: 'Stage 4 · Coding 内核与 Harness 工程',
  5: 'Stage 5 · 科学评估与持续进化',
  6: 'Stage 6 · 多 Agent、多模态与后训练',
};

export function generateStaticParams() {
  return chapters.map((ch) => ({ stage: ch.stageSlug, chapter: ch.id }));
}

export default async function ChapterWorkbenchPage({
  params,
}: {
  params: Promise<{ stage: string; chapter: string }>;
}) {
  const { stage, chapter: chapterId } = await params;
  const sortedChapters = [...chapters].sort((a, b) => a.stage - b.stage || a.order - b.order);
  const chapter = sortedChapters.find((c) => c.stageSlug === stage && c.id === chapterId);
  if (!chapter) notFound();

  const groupedStages = Array.from(
    sortedChapters.reduce((map, ch) => {
      const list = map.get(ch.stage) ?? [];
      list.push(ch);
      map.set(ch.stage, list);
      return map;
    }, new Map<number, typeof sortedChapters>())
  );

  const chapterCases = cases.filter((c) => chapter.caseIds.includes(c.id));
  const chapterQuiz = quizzes.find((q) => q.id === chapter.quizId);
  const pickExt = (ids: string[]) =>
    extensions
      .filter((e) => ids.includes(e.id))
      .map((e) => ({
        id: e.id,
        title: e.title,
        summary: e.summary,
        maturity: e.maturity,
        readingMinutes: e.readingMinutes,
        htmlBody: e.body,
      }));

  const currentIdx = sortedChapters.findIndex((c) => c.id === chapter.id);
  const prevChapter = currentIdx > 0 ? sortedChapters[currentIdx - 1] : null;
  const nextChapter = currentIdx < sortedChapters.length - 1 ? sortedChapters[currentIdx + 1] : null;

  const sidebar = (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
      <div className="font-semibold text-slate-200">循序渐进学习地图</div>
      <div className="mt-3 space-y-4">
        {groupedStages.map(([stageNum, stageChs]) => (
          <div key={stageNum}>
            <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-sky-400">
              {STAGE_TITLES[stageNum] ?? `Stage ${stageNum}`}
            </div>
            <ul className="space-y-1">
              {stageChs.map((ch) => (
                <li key={ch.id}>
                  <Link
                    href={`/learn/${ch.stageSlug}/${ch.id}`}
                    className={`block rounded-md px-2.5 py-1.5 transition ${
                      ch.id === chapter.id
                        ? 'bg-sky-500/20 font-medium text-sky-200 ring-1 ring-sky-500/40'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-slate-500">
                      <span>
                        Ch {ch.stage}.{ch.order} · {ch.masteryLevel}
                      </span>
                      {ch.shopPilotVersion && <span className="text-amber-400">{ch.shopPilotVersion}</span>}
                    </div>
                    <div className="mt-0.5 leading-snug">{ch.title}</div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );

  const content = (
    <div className="space-y-5">
      <header className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-sky-300">
            {chapter.masteryLevel} · Ch {chapter.stage}.{chapter.order}
          </span>
          {chapter.shopPilotVersion && (
            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-amber-300">
              ShopPilot {chapter.shopPilotVersion}
            </span>
          )}
          <MaturityBadge maturity={chapter.maturity} />
          <span className="text-slate-500">预计 {chapter.estimatedMinutes} 分钟</span>
        </div>
        <h1 className="mt-3 text-xl font-bold text-slate-50">{chapter.title}</h1>
        <p className="mt-1.5 text-sm text-slate-300">{chapter.subtitle}</p>
      </header>

      <CSharpAnalogyCard items={chapter.csharpAnalogies} />

      <article
        className="prose prose-invert prose-sm max-w-none rounded-xl border border-slate-800 bg-slate-900/60 p-5 text-slate-200"
        dangerouslySetInnerHTML={{ __html: chapter.body }}
      />

      <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <h2 className="text-sm font-semibold text-slate-100">
          逐步演化案例剖析（{chapterCases.length} 例）
        </h2>
        {chapterCases.map((cs) => (
          <div key={cs.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-amber-200">
                {'★'.repeat(Number(cs.difficulty))} {cs.title}
              </h3>
              <MaturityBadge maturity={cs.maturity} />
            </div>
            <div className="mt-2.5 space-y-2 leading-relaxed text-slate-300">
              <p><strong className="text-slate-100">业务背景：</strong>{cs.context}</p>
              <p><strong className="text-rose-300">失败初版：</strong>{cs.failurePattern}</p>
              <p><strong className="text-amber-300">根因剖析：</strong>{cs.rootCause}</p>
              <p><strong className="text-emerald-300">生产改造：</strong>{cs.productionFix}</p>
            </div>
          </div>
        ))}
      </section>

      {chapter.capstoneTitle && (
        <section className="rounded-xl border border-amber-500/40 bg-amber-950/20 p-5 text-xs">
          <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-amber-200">
            <Award className="h-4 w-4 text-amber-400" />
            阶段综合大作业：{chapter.capstoneTitle}
          </h2>
          <ul className="mt-2.5 list-disc space-y-1 pl-5 text-slate-200">
            {chapter.capstoneChecklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      <ExtensionHub
        key={`ext-${chapter.id}`}
        l1={pickExt(chapter.extensionTiers.l1Ids)}
        l2={pickExt(chapter.extensionTiers.l2Ids)}
        l3={pickExt(chapter.extensionTiers.l3Ids)}
      />

      {chapterQuiz && (
        <ChapterQuizClient key={chapterQuiz.id} quizId={chapterQuiz.id} questions={chapterQuiz.questions} />
      )}

      <div className="flex items-center justify-between pt-2 text-xs">
        {prevChapter ? (
          <Link
            href={`/learn/${prevChapter.stageSlug}/${prevChapter.id}`}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-300 hover:bg-slate-800"
          >
            ← 上一章：Ch {prevChapter.stage}.{prevChapter.order}
          </Link>
        ) : (
          <span />
        )}
        {nextChapter && (
          <Link
            href={`/learn/${nextChapter.stageSlug}/${nextChapter.id}`}
            className="rounded-md bg-sky-500 px-3.5 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
          >
            下一章：Ch {nextChapter.stage}.{nextChapter.order} →
          </Link>
        )}
      </div>
    </div>
  );

  const labPanel =
    chapter.labKind === 't1_token_sim' ? (
      <TokenTemperatureSimulator key={`sim-${chapter.id}`} />
    ) : chapter.labKind === 't1_eval_sandbox' ? (
      <EvalStatsSandbox key={`eval-${chapter.id}`} />
    ) : chapter.labKind === 't1_topology_viz' ? (
      <MultiAgentTopologyVisualizer key={`topo-${chapter.id}`} />
    ) : chapter.labKind === 't3_cli' ? (
      <ChapterT3LabClient
        key={`t3-${chapter.id}`}
        chapterId={chapter.id}
        labId={chapter.labIds[0] ?? 'lab-02-04'}
        cliCommand={
          chapter.cliCommand ??
          `uv --directory labs run agent-lab verify ${chapter.labIds[0] ?? 'lab-02-04'}`
        }
        runtimeBadges={chapter.runtimeBadges}
      />
    ) : (
      <ChapterLabClient
        key={chapter.id}
        chapterId={chapter.id}
        labId={chapter.labIds[0] ?? 'lab-00-03'}
        starterCode={chapter.starterCode}
      />
    );

  return <WorkbenchShell sidebar={sidebar} content={content} labPanel={labPanel} />;
}
