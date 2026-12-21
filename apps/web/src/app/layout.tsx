import type { Metadata } from 'next';
import Link from 'next/link';
import { AmbientSoundMixer } from '@/components/nav/AmbientSoundMixer';
import { GlobalSearchModal } from '@/components/nav/GlobalSearchModal';
import { HeaderNav } from '@/components/nav/HeaderNav';
import { KeyboardShortcutsModal } from '@/components/nav/KeyboardShortcutsModal';
import { PwaRegistrar } from '@/components/nav/PwaRegistrar';
import { ThemeToggle } from '@/components/nav/ThemeToggle';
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

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('agentcraft-theme');if(t==='light'||t==='dark'){document.documentElement.dataset.theme=t;document.documentElement.classList.toggle('dark',t==='dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">
        <PwaRegistrar />
        <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur print:hidden">
          <div className="mx-auto flex h-14 max-w-[1720px] items-center justify-between gap-2 px-4 lg:px-6">
            <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight text-slate-100">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/20 font-mono text-xs font-bold text-sky-300 ring-1 ring-sky-500/40">
                AC
              </span>
              <span>AgentCraft</span>
              <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline">
                0 → Expert
              </span>
            </Link>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5 lg:gap-4">
              <GlobalSearchModal />
              <HeaderNav />
              <AmbientSoundMixer />
              <ThemeToggle />
              <KeyboardShortcutsModal />
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
