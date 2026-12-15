import { cases, chapters, extensions, glossary, quizzes } from '#site/content';
import { Award, BookMarked, ExternalLink, GitCommitHorizontal } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CaseMetricsAndDiff } from '@/components/cases/CaseMetricsAndDiff';
import { BilingualPatternCard } from '@/components/workbench/BilingualPatternCard';
import { ChapterKeyboardNav } from '@/components/workbench/ChapterKeyboardNav';
import { ChapterLabClient } from '@/components/workbench/ChapterLabClient';
import { ChapterNotesAndStatus } from '@/components/workbench/ChapterNotesAndStatus';
import { ChapterQuizClient } from '@/components/workbench/ChapterQuizClient';
import { ChapterT3LabClient } from '@/components/workbench/ChapterT3LabClient';
import { CSharpAnalogyCard } from '@/components/workbench/CSharpAnalogyCard';
import { ExtensionHub } from '@/components/workbench/ExtensionHub';
import { InteractiveSidebar, type SidebarStageGroup } from '@/components/workbench/InteractiveSidebar';
import { MaturityBadge } from '@/components/workbench/MaturityBadge';
import { MechanismVisualizer } from '@/components/workbench/MechanismVisualizer';
import { ProseArticle, type GlossaryQuickEntry } from '@/components/workbench/ProseArticle';
import { WorkbenchShell } from '@/components/workbench/WorkbenchShell';
import { ContextCacheBudgetLab } from '@/components/xray/ContextCacheBudgetLab';
import { EvalStatsSandbox } from '@/components/xray/EvalStatsSandbox';
import { HybridRagLab } from '@/components/xray/HybridRagLab';
import { MultiAgentTopologyVisualizer } from '@/components/xray/MultiAgentTopologyVisualizer';
import { RedTeamSecurityArena } from '@/components/xray/RedTeamSecurityArena';
import { TokenTemperatureSimulator } from '@/components/xray/TokenTemperatureSimulator';
import { getBilingualPatternForChapter } from '@/lib/content/bilingual-patterns';
import { T3_BROWSER_MICRO_CHALLENGES } from '@/lib/content/t3-browser-challenges';
import { loadT3LabSources } from '@/lib/content/t3-sources';
import { annotateGlossaryHtml } from '@/lib/syntax/glossary-annotate';
import { extractHeadingsFromHtml } from '@/lib/syntax/highlight';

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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stage: string; chapter: string }>;
}): Promise<Metadata> {
  const { stage, chapter: chapterId } = await params;
  const chapter = chapters.find((c) => c.stageSlug === stage && c.id === chapterId);
  if (!chapter) {
    return { title: '章节未找到' };
  }
  const fullTitle = `Ch ${chapter.stage}.${chapter.order} · ${chapter.title}`;
  return {
    title: fullTitle,
    description: chapter.subtitle,
    openGraph: {
      siteName: 'AgentCraft',
      locale: 'zh_CN',
      title: `${fullTitle} | AgentCraft`,
      description: chapter.subtitle,
      type: 'article',
    },
  };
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

  const sidebarGroups: SidebarStageGroup[] = Array.from(
    sortedChapters.reduce((map, ch) => {
      const list = map.get(ch.stage) ?? [];
      list.push({
        id: ch.id,
        stageSlug: ch.stageSlug,
        stage: ch.stage,
        order: ch.order,
        masteryLevel: ch.masteryLevel,
        title: ch.title,
        shopPilotVersion: ch.shopPilotVersion,
      });
      map.set(ch.stage, list);
      return map;
    }, new Map<number, SidebarStageGroup['chapters']>())
  ).map(([stageNum, chList]) => ({
    stage: stageNum,
    title: STAGE_TITLES[stageNum] ?? `Stage ${stageNum}`,
    chapters: chList,
  }));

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
  const prereqChapters = chapter.prerequisites
    .map((pid) => sortedChapters.find((c) => c.id === pid))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const allGlossaryTerms = glossary[0]?.terms ?? [];
  const annotated = annotateGlossaryHtml(chapter.body, allGlossaryTerms);
  const matchedGlossaryMap: Record<string, GlossaryQuickEntry> = {};
  for (const gid of annotated.matchedIds) {
    const t = allGlossaryTerms.find((item) => item.id === gid);
    if (!t) continue;
    const hostCh = sortedChapters.find((c) => c.id === t.chapterId);
    matchedGlossaryMap[gid] = {
      id: t.id,
      term: t.term,
      stage: t.stage,
      chapterHref: hostCh ? `/learn/${hostCh.stageSlug}/${hostCh.id}` : '/learn/stage-00/ch-00-01',
      chapterLabel: hostCh ? `Ch ${hostCh.stage}.${hostCh.order} ${hostCh.title}` : 'Stage 0 课程',
      plainExplain: t.plainExplain,
      csharpAnalogy: t.csharpAnalogy,
      pitfall: t.pitfall,
    };
  }

  const sidebar = (
    <InteractiveSidebar
      groups={sidebarGroups}
      currentChapterId={chapter.id}
      currentStage={chapter.stage}
    />
  );

  const content = (
    <div className="space-y-5">
      <ChapterKeyboardNav
        prevHref={prevChapter ? `/learn/${prevChapter.stageSlug}/${prevChapter.id}` : null}
        nextHref={nextChapter ? `/learn/${nextChapter.stageSlug}/${nextChapter.id}` : null}
      />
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
          <span className="text-slate-400">预计 {chapter.estimatedMinutes} 分钟</span>
        </div>
        <h1 className="mt-3 text-xl font-bold text-slate-50">{chapter.title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{chapter.subtitle}</p>
        {prereqChapters.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1 text-slate-400">
              <GitCommitHorizontal className="h-3.5 w-3.5 text-sky-400" />
              建议前置章节：
            </span>
            {prereqChapters.map((pre) => (
              <Link
                key={pre.id}
                href={`/learn/${pre.stageSlug}/${pre.id}`}
                className="rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-sky-300 hover:border-sky-500/50 hover:text-sky-200"
              >
                Ch {pre.stage}.{pre.order} · {pre.title}
              </Link>
            ))}
          </div>
        )}
      </header>

      <ChapterNotesAndStatus
        key={chapter.id}
        chapterId={chapter.id}
        chapterTitle={`Ch ${chapter.stage}.${chapter.order} ${chapter.title}`}
      />

      <CSharpAnalogyCard items={chapter.csharpAnalogies} />

      <MechanismVisualizer chapterId={chapter.id} />

      {(() => {
        const bilingual = getBilingualPatternForChapter(chapter.id);
        return bilingual ? <BilingualPatternCard pattern={bilingual} /> : null;
      })()}

      <ProseArticle
        html={annotated.html}
        headings={extractHeadingsFromHtml(chapter.body)}
        glossaryTerms={matchedGlossaryMap}
      />

      <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100">
            逐步演化案例剖析（{chapterCases.length} 例）
          </h2>
          <Link href="/cases" className="text-[11px] text-sky-300 hover:text-sky-200">
            查看全部 45 案例 →
          </Link>
        </div>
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
            <CaseMetricsAndDiff
              impactMetrics={cs.impactMetrics}
              codeLanguage={cs.codeLanguage}
              antiPatternHtml={cs.antiPatternHtml}
              fixedHtml={cs.fixedHtml}
            />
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

      {chapter.references.length > 0 && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs">
          <h2 className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
            <BookMarked className="h-3.5 w-3.5 text-sky-400" />
            权威参考论文与官方规范（最近复核：{chapter.lastReviewedAt}）
          </h2>
          <ul className="mt-2.5 space-y-1.5 text-slate-300">
            {chapter.references.map((ref) => (
              <li key={`${ref.title}-${ref.source}`} className="flex flex-wrap items-baseline justify-between gap-2">
                {ref.url ? (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-sky-300 hover:text-sky-200 hover:underline"
                  >
                    {ref.title}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="font-medium text-slate-100">{ref.title}</span>
                )}
                <span className="font-mono text-[11px] text-slate-400">{ref.source}</span>
              </li>
            ))}
          </ul>
        </section>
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

  const primaryLabId = chapter.labIds[0] ?? chapter.id.replace(/^ch-/, 'lab-');
  const t3Sources = chapter.labKind === 't3_cli' ? loadT3LabSources(primaryLabId) : [];
  const t3BrowserChallenge =
    chapter.labKind === 't3_cli' ? T3_BROWSER_MICRO_CHALLENGES[primaryLabId] : undefined;
  const t3InteractiveSandbox =
    primaryLabId === 'lab-02-04' ? (
      <HybridRagLab key="rag-sim" chapterId={chapter.id} labId={primaryLabId} />
    ) : primaryLabId === 'lab-04-03' ? (
      <RedTeamSecurityArena key="redteam-sim" chapterId={chapter.id} labId={primaryLabId} />
    ) : undefined;

  const labPanel =
    chapter.labKind === 't1_token_sim' ? (
      <TokenTemperatureSimulator key={`sim-${chapter.id}`} chapterId={chapter.id} labId={primaryLabId} />
    ) : chapter.labKind === 't1_eval_sandbox' ? (
      <EvalStatsSandbox key={`eval-${chapter.id}`} chapterId={chapter.id} labId={primaryLabId} />
    ) : chapter.labKind === 't1_topology_viz' ? (
      <MultiAgentTopologyVisualizer key={`topo-${chapter.id}`} chapterId={chapter.id} labId={primaryLabId} />
    ) : chapter.labKind === 't3_cli' ? (
      <ChapterT3LabClient
        key={`t3-${chapter.id}`}
        chapterId={chapter.id}
        labId={primaryLabId}
        cliCommand={
          chapter.cliCommand ??
          `uv --directory labs run agent-lab verify ${primaryLabId}`
        }
        runtimeBadges={chapter.runtimeBadges}
        sourceFiles={t3Sources}
        browserChallenge={t3BrowserChallenge}
        interactiveSandbox={t3InteractiveSandbox}
      />
    ) : (
      <div className="space-y-4">
        <ChapterLabClient
          key={chapter.id}
          chapterId={chapter.id}
          labId={primaryLabId}
          starterCode={chapter.starterCode}
          challengeCode={chapter.challengeCode}
          challengeHints={chapter.challengeHints}
        />
        {chapter.id === 'ch-01-02' && (
          <ContextCacheBudgetLab
            chapterId={chapter.id}
            labId="bonus-01-02-budget"
            recordToRadar={false}
          />
        )}
      </div>
    );

  return <WorkbenchShell sidebar={sidebar} content={content} labPanel={labPanel} />;
}
