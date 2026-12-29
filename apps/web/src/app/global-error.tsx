'use client';

import { useState } from 'react';
import { clearServiceWorkerAndCaches } from '@/components/nav/PwaRegistrar';

export default function GlobalError({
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
    <html lang="zh-CN" className="dark">
      <body className="flex min-h-screen items-center justify-center bg-[#0b0f17] p-6 text-slate-100 antialiased">
        <main className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900/90 p-6 text-center shadow-2xl">
          <h1 className="text-xl font-bold text-slate-50">页面渲染遇到意外中断</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            这通常是版本升级后浏览器残留旧缓存导致的。你的本地学习进度与笔记仍保存在 IndexedDB 中，点击下方按钮即可安全恢复。
          </p>
          {error?.message && (
            <pre className="mt-4 max-h-32 overflow-auto rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-left font-mono text-[11px] text-rose-200">
              {error.message}
            </pre>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2.5 text-xs font-semibold">
            <button
              type="button"
              onClick={handleHardRefresh}
              disabled={clearing}
              className="rounded-lg bg-sky-500 px-4 py-2 text-slate-950 hover:bg-sky-400 disabled:opacity-60"
            >
              {clearing ? '正在清理缓存...' : '清除缓存并刷新'}
            </button>
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-lg border border-slate-700 bg-slate-950 px-4 py-2 text-slate-200 hover:bg-slate-800"
            >
              重试渲染
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
