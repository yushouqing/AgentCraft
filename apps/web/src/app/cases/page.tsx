import { cases, chapters } from '#site/content';
import { Briefcase } from 'lucide-react';
import type { Metadata } from 'next';
import { CasesExplorer, type CaseExplorerItem } from '@/components/cases/CasesExplorer';

export const metadata: Metadata = {
  title: '全站生产案例库 · ShopPilot v0.1 → v1.0',
  description: '覆盖 Stage 0–6 的原创 AI Agent 生产故障复盘、ShopPilot 演化主线与反模式/修复代码对照。',
};

export default function CasesPage() {
  const sortedCases = [...cases].sort((a, b) => a.stage - b.stage || a.id.localeCompare(b.id));
  const items: CaseExplorerItem[] = sortedCases.map((cs) => {
    const ch = chapters.find((c) => c.caseIds.includes(cs.id));
    return {
      id: cs.id,
      stage: cs.stage,
      difficulty: cs.difficulty,
      isShopPilot: cs.isShopPilot,
      shopPilotVersion: cs.shopPilotVersion,
      title: cs.title,
      maturity: cs.maturity,
      context: cs.context,
      failurePattern: cs.failurePattern,
      rootCause: cs.rootCause,
      productionFix: cs.productionFix,
      codeLanguage: cs.codeLanguage,
      antiPatternHtml: cs.antiPatternHtml,
      fixedHtml: cs.fixedHtml,
      impactMetrics: cs.impactMetrics,
      chapterHref: ch ? `/learn/${ch.stageSlug}/${ch.id}` : '/learn/stage-00/ch-00-01',
      chapterLabel: ch ? `Ch ${ch.stage}.${ch.order} ${ch.title}` : 'Stage 0 课程',
    };
  });

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <header className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
          <Briefcase className="h-3.5 w-3.5" />
          ShopPilot v0.1 → v1.0 全程演化主线 & 生产故障复盘库
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-50">
          全站 {items.length} 例原创生产案例库
        </h1>
        <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
          覆盖从单次问答幻觉到缓存失效、混合 RAG 漏召回、MCP 遮蔽投毒、Shell AST 绕过、McNemar 假提升与 .NET 9 企业多 Agent 融合的完整一线工程实战剖析。
        </p>
      </header>

      <CasesExplorer items={items} />
    </main>
  );
}
