'use client';

import { BookOpen, Briefcase, Compass, Lightbulb, Radar, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export interface SearchIndexItem {
  id: string;
  kind: 'chapter' | 'case' | 'extension' | 'radar' | 'glossary';
  title: string;
  subtitle: string;
  href: string;
  badge: string;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('.cm-editor'));
}

export function GlobalSearchModal({ items }: { items: SearchIndexItem[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (!openRef.current && isEditableTarget(e.target)) {
          return;
        }
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(timer);
    }
    setQuery('');
    return undefined;
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 10);
    return items
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.subtitle.toLowerCase().includes(q) ||
          it.badge.toLowerCase().includes(q) ||
          it.id.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [items, query]);

  const iconFor = (kind: SearchIndexItem['kind']) => {
    if (kind === 'chapter') return <BookOpen className="h-3.5 w-3.5 text-sky-400" />;
    if (kind === 'case') return <Briefcase className="h-3.5 w-3.5 text-amber-400" />;
    if (kind === 'extension') return <Compass className="h-3.5 w-3.5 text-emerald-400" />;
    if (kind === 'glossary') return <Lightbulb className="h-3.5 w-3.5 text-amber-300" />;
    return <Radar className="h-3.5 w-3.5 text-violet-400" />;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
        aria-label="打开全站搜索"
      >
        <Search className="h-3.5 w-3.5 text-sky-400" />
        <span className="hidden sm:inline">搜索章节 / 案例 / 概念</span>
        <kbd className="hidden rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 md:inline">
          Ctrl K
        </kbd>
      </button>

      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/80 p-4 pt-20 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-label="全站知识检索"
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-2xl overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b border-slate-800 px-4 py-3">
                <Search className="h-4 w-4 text-sky-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="输入关键词：KV Cache、MCP、ShopPilot、McNemar、.NET 9、ReAct、TCB..."
                  className="flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  aria-label="关闭搜索"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-96 overflow-y-auto p-2">
                {results.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    未找到与 “{query}” 匹配的章节、案例或技术雷达条目。
                  </div>
                ) : (
                  <ul className="space-y-1">
                    {results.map((item) => (
                      <li key={`${item.kind}-${item.id}`}>
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          className="flex items-start gap-2.5 rounded-lg px-3 py-2 text-xs transition hover:bg-slate-800"
                        >
                          <span className="mt-0.5 shrink-0">{iconFor(item.kind)}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-semibold text-slate-100">{item.title}</span>
                              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                                {item.badge}
                              </span>
                            </div>
                            <p className="mt-0.5 truncate text-[11px] text-slate-400">{item.subtitle}</p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
