'use client';

import { Keyboard, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('.cm-editor'));
}

const SHORTCUTS = [
  { keys: 'Ctrl K / ⌘ K', desc: '打开全站知识检索（章节、案例、60 词术语、雷达）' },
  { keys: '?', desc: '打开 / 关闭本快捷键指南' },
  { keys: '[  /  ]', desc: '在章节学习工作台中快速切换上一章 / 下一章' },
  { keys: 'Ctrl Enter', desc: '在 Python 实验工作台中一键触发「零Key模拟」运行' },
  { keys: '↑  /  ↓  +  Enter', desc: '在全站搜索弹窗中上下选择并直达目标页面' },
  { keys: 'Esc', desc: '快速关闭任意弹窗、AI 助教抽屉、术语浮窗或移动端菜单' },
];

export function KeyboardShortcutsModal() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.defaultPrevented) return;
      if (e.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (isEditableTarget(e.target)) return;
        setOpen((v) => {
          if (!v && document.querySelector('[role="dialog"]')) return false;
          e.preventDefault();
          return !v;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="查看全站键盘快捷键"
        title="全站快捷键指南（按 ? 键随时呼出）"
        className="hidden items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 p-1.5 text-slate-300 transition hover:border-sky-500/50 hover:text-sky-300 sm:inline-flex"
      >
        <Keyboard className="h-3.5 w-3.5" />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shortcuts-modal-title"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h2
                  id="shortcuts-modal-title"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-100"
                >
                  <Keyboard className="h-4 w-4 text-sky-400" />
                  工程师高效键盘快捷键
                </h2>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="关闭快捷键指南"
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ul className="mt-3 space-y-2.5 text-xs">
                {SHORTCUTS.map((s) => (
                  <li key={s.keys} className="flex items-center justify-between gap-3">
                    <span className="text-slate-300">{s.desc}</span>
                    <kbd className="shrink-0 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                      {s.keys}
                    </kbd>
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
