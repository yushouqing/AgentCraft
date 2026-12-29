'use client';

import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { clearServiceWorkerAndCaches } from '@/components/nav/PwaRegistrar';

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [clearing, setClearing] = useState(false);

  const handleHardRefresh = () => {
    setClearing(true);
    void clearServiceWorkerAndCaches().finally(() => {
      window.location.reload();
    });
  };

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <AlertTriangle className="h-10 w-10 text-amber-400" />
      <h1 className="mt-4 text-2xl font-bold text-slate-50">页面加载遇到临时异常</h1>
      <p className="mt-2 text-sm text-slate-400">
        你的本地学习进度、笔记与代码草稿保存在浏览器 IndexedDB 中，未受影响。若刚刚升级过版本，建议点击「清除缓存并刷新」以清理旧版静态缓存。
      </p>
      {error?.message && (
        <pre className="mt-4 max-w-full overflow-x-auto rounded-lg border border-rose-500/30 bg-rose-950/20 px-3 py-2 font-mono text-xs text-rose-200">
          {error.message}
        </pre>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3 text-xs font-semibold">
        <button
          type="button"
          onClick={handleHardRefresh}
          disabled={clearing}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2.5 text-slate-950 hover:bg-sky-400 disabled:opacity-60"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {clearing ? '正在清理缓存...' : '清除缓存并刷新'}
        </button>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-slate-200 hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          重新尝试渲染
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-slate-200 hover:bg-slate-800"
        >
          返回首页
        </Link>
      </div>
    </main>
  );
}
