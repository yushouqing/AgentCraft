import { cases, chapters, extensions } from '#site/content';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChapterLabClient } from '@/components/workbench/ChapterLabClient';
import { CSharpAnalogyCard } from '@/components/workbench/CSharpAnalogyCard';
import { ExtensionHub } from '@/components/workbench/ExtensionHub';
import { MaturityBadge } from '@/components/workbench/MaturityBadge';
import { WorkbenchShell } from '@/components/workbench/WorkbenchShell';

export function generateStaticParams() {
  return chapters.map((ch) => ({ stage: ch.stageSlug, chapter: ch.id }));
}

export default async function ChapterWorkbenchPage({
  params,
}: {
  params: Promise<{ stage: string; chapter: string }>;
}) {
  const { stage, chapter: chapterId } = await params;
  const chapter = chapters.find((c) => c.stageSlug === stage && c.id === chapterId);
  if (!chapter) notFound();

  const chapterCases = cases.filter((c) => chapter.caseIds.includes(c.id));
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

  const sidebar = (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
      <div className="font-semibold text-slate-200">学习地图</div>
      <ul className="mt-2 space-y-1.5">
        {chapters.map((ch) => (
          <li key={ch.id}>
            <Link
              href={`/learn/${ch.stageSlug}/${ch.id}`}
              className={`block rounded-md px-2.5 py-1.5 ${
                ch.id === chapter.id
                  ? 'bg-sky-500/20 font-medium text-sky-300 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <div className="font-mono text-[10px] text-slate-500">
                {ch.masteryLevel} · Stage {ch.stage}
              </div>
              <div>{ch.title}</div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  const content = (
    <div className="space-y-5">
      <header className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-sky-500/20 px-2 py-0.5 font-mono text-sky-300">
            {chapter.masteryLevel} · Stage {chapter.stage}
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
        <h2 className="text-sm font-semibold text-slate-100">演化案例剖析（{chapterCases.length} 例）</h2>
        {chapterCases.map((cs) => (
          <div key={cs.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-amber-200">{cs.title}</h3>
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

      <ExtensionHub
        l1={pickExt(chapter.extensionTiers.l1Ids)}
        l2={pickExt(chapter.extensionTiers.l2Ids)}
        l3={pickExt(chapter.extensionTiers.l3Ids)}
      />
    </div>
  );

  const primaryLabId = chapter.labIds[0] ?? 'lab-00-03';
  const labPanel = (
    <ChapterLabClient
      chapterId={chapter.id}
      labId={primaryLabId}
      starterCode={chapter.starterCode}
    />
  );

  return <WorkbenchShell sidebar={sidebar} content={content} labPanel={labPanel} />;
}
