import { ArrowLeft, BookOpen, Compass } from 'lucide-react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-xs font-semibold text-sky-300">
        404 · 页面走丢了
      </span>
      <h1 className="mt-4 text-3xl font-bold text-slate-50">找不到你访问的学习页面</h1>
      <p className="mt-2 text-sm text-slate-400">
        可能是章节链接拼写有误，或该页面已迁移。你可以回到首页或直接进入 3 分钟能力摸底与交互工作台。
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-semibold">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2.5 text-slate-950 hover:bg-sky-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回首页地图
        </Link>
        <Link
          href="/diagnostic"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-slate-200 hover:bg-slate-800"
        >
          <Compass className="h-3.5 w-3.5 text-sky-400" />
          3 分钟能力摸底
        </Link>
        <Link
          href="/learn/stage-00/ch-00-01"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-slate-200 hover:bg-slate-800"
        >
          <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
          进入 Stage 0 第一课
        </Link>
      </div>
    </main>
  );
}
