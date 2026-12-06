import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'AgentCraft — C# 工程师的 AI Agent 专家养成平台',
  description: '从 0 基础小白到 AI Agent 专家的渐进式交互学习、零 Key 网页 Python 沙箱与工程实战平台',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className="dark">
      <body className="min-h-screen antialiased">
        <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-[1680px] items-center justify-between px-4 lg:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight text-slate-100">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/20 font-mono text-xs font-bold text-sky-300 ring-1 ring-sky-500/40">
                AC
              </span>
              <span>AgentCraft</span>
              <span className="hidden rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 sm:inline">
                0 → Expert
              </span>
            </Link>

            <nav className="flex items-center gap-4 text-xs font-medium text-slate-300">
              <Link href="/learn/stage-00/ch-00-01" className="hover:text-sky-300">
                交互工作台
              </Link>
              <Link href="/tech-radar" className="hover:text-sky-300">
                2026+ 技术雷达
              </Link>
              <Link href="/progress" className="hover:text-sky-300">
                能力雷达与备份
              </Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
