import { cases, chapters, extensions, glossary, techRadar } from '#site/content';
import type { Metadata } from 'next';
import Link from 'next/link';
import { GlobalSearchModal, type SearchIndexItem } from '@/components/nav/GlobalSearchModal';
import { HeaderNav } from '@/components/nav/HeaderNav';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://agentcraft.dev'),
  title: {
    default: 'AgentCraft — C# 工程师的 AI Agent 专家养成平台',
    template: '%s | AgentCraft',
  },
  description: '从 0 基础小白到 AI Agent 专家的渐进式交互学习、零 Key 网页 Python 沙箱与工程实战平台',
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: 'AgentCraft',
    title: 'AgentCraft — C# 工程师的 AI Agent 专家养成平台',
    description: '7 大阶段 31 章硬核课程、零 Key 网页 Python 实验沙箱、ShopPilot v0.1 → v1.0 全程生产案例演化与 7 维专家能力雷达。',
  },
};

function buildSearchIndex(): SearchIndexItem[] {
  const sortedChapters = [...chapters].sort((a, b) => a.stage - b.stage || a.order - b.order);
  const items: SearchIndexItem[] = [];

  for (const ch of sortedChapters) {
    items.push({
      id: ch.id,
      kind: 'chapter',
      title: `Ch ${ch.stage}.${ch.order} · ${ch.title}`,
      subtitle: ch.subtitle,
      href: `/learn/${ch.stageSlug}/${ch.id}`,
      badge: `${ch.masteryLevel}${ch.shopPilotVersion ? ` · ${ch.shopPilotVersion}` : ''}`,
    });
  }

  for (const cs of cases) {
    items.push({
      id: cs.id,
      kind: 'case',
      title: cs.title,
      subtitle: cs.rootCause,
      href: `/cases#${cs.id}`,
      badge: cs.shopPilotVersion ? `ShopPilot ${cs.shopPilotVersion}` : `Stage ${cs.stage} 案例`,
    });
  }

  for (const ext of extensions) {
    const hostChapter = sortedChapters.find((c) => c.stage === ext.stage);
    items.push({
      id: ext.id,
      kind: 'extension',
      title: `[${ext.tier}] ${ext.title}`,
      subtitle: ext.summary,
      href: hostChapter ? `/learn/${hostChapter.stageSlug}/${hostChapter.id}` : '/learn/stage-00/ch-00-01',
      badge: `Stage ${ext.stage} ${ext.tier}`,
    });
  }

  for (const bundle of techRadar) {
    for (const r of bundle.items) {
      items.push({
        id: r.id,
        kind: 'radar',
        title: r.title,
        subtitle: r.summary,
        href: '/tech-radar',
        badge: r.ring.toUpperCase(),
      });
    }
  }

  for (const term of glossary[0]?.terms ?? []) {
    items.push({
      id: `glossary-${term.id}`,
      kind: 'glossary',
      title: `术语 · ${term.term}`,
      subtitle: term.plainExplain,
      href: `/glossary#${term.id}`,
      badge: `S${term.stage} 大白话`,
    });
  }

  return items;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const searchItems = buildSearchIndex();

  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-[1720px] items-center justify-between gap-3 px-4 lg:px-6">
            <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-slate-100">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/20 font-mono text-xs font-bold text-sky-300 ring-1 ring-sky-500/40">
                AC
              </span>
              <span>AgentCraft</span>
              <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                0 → Expert
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3 md:gap-5">
              <GlobalSearchModal items={searchItems} />
              <HeaderNav />
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
