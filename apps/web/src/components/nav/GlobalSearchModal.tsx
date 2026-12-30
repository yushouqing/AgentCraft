'use client';

import { BookOpen, Briefcase, Compass, Lightbulb, Radar, Search, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import { withBasePath } from '@/lib/runtime/base-path';

export interface SearchIndexItem {
  id: string;
  kind: 'chapter' | 'case' | 'extension' | 'radar' | 'glossary';
  title: string;
  subtitle: string;
  href: string;
  badge: string;
}

let cachedRemoteItems: SearchIndexItem[] | null = null;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('.cm-editor'));
}

export function GlobalSearchModal({ items }: { items?: SearchIndexItem[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [remoteItems, setRemoteItems] = useState<SearchIndexItem[]>(() => cachedRemoteItems ?? []);
  const [loadingIndex, setLoadingIndex] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const openRef = useRef(open);
  openRef.current = open;

  const sourceItems = items ?? remoteItems;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open || items) return;
    if (cachedRemoteItems) {
      setRemoteItems(cachedRemoteItems);
      setLoadingIndex(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setLoadingIndex(true);
    void fetch(withBasePath('/search-index.json'), { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: SearchIndexItem[]) => {
        if (!Array.isArray(data) || data.length === 0) return;
        cachedRemoteItems = data;
        if (active) setRemoteItems(data);
      })
      .catch(() => {
        // graceful fallback: do not poison cache so next open can retry
      })
      .finally(() => {
        if (active) setLoadingIndex(false);
      });
    return () => {
      active = false;
      controller.abort();
      setLoadingIndex(false);
    };
  }, [open, items]);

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
    setActiveIdx(0);
    return undefined;
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sourceItems.slice(0, 10);
    return sourceItems
      .filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          it.subtitle.toLowerCase().includes(q) ||
          it.badge.toLowerCase().includes(q) ||
          it.id.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [sourceItems, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, results.length]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => {
        const next = (prev + 1) % results.length;
        listRef.current?.querySelector<HTMLAnchorElement>(`a[data-search-idx="${next}"]`)?.scrollIntoView?.({ block: 'nearest' });
        return next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => {
        const next = (prev - 1 + results.length) % results.length;
        listRef.current?.querySelector<HTMLAnchorElement>(`a[data-search-idx="${next}"]`)?.scrollIntoView?.({ block: 'nearest' });
        return next;
      });
    } else if (e.key === 'Enter') {
      const target = results[activeIdx];
      if (target) {
        e.preventDefault();
        const linkEl = listRef.current?.querySelector<HTMLAnchorElement>(`a[data-search-idx="${activeIdx}"]`);
        if (linkEl) {
          linkEl.click();
        } else {
          setOpen(false);
        }
      }
    }
  };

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
        <span className="hidden sm:inline">搜索章节 / 案例 / 术语</span>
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
                  onKeyDown={handleInputKeyDown}
                  placeholder="输入关键词（↑↓ 选择，Enter 跳转）：KV Cache、MCP、ShopPilot、McNemar..."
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
                {loadingIndex ? (
                  <div className="py-10 text-center text-xs text-slate-400">正在载入全站知识索引...</div>
                ) : results.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    未找到与 “{query}” 匹配的章节、案例、术语或技术雷达条目。
                  </div>
                ) : (
                  <ul ref={listRef} role="listbox" className="space-y-1">
                    {results.map((item, idx) => {
                      const isActive = idx === activeIdx;
                      return (
                        <li key={`${item.kind}-${item.id}`} role="option" aria-selected={isActive}>
                          <Link
                            href={item.href}
                            data-search-idx={idx}
                            onMouseEnter={() => setActiveIdx(idx)}
                            onClick={() => setOpen(false)}
                            className={`flex items-start gap-2.5 rounded-lg px-3 py-2 text-xs transition ${
                              isActive ? 'bg-sky-500/20 ring-1 ring-sky-500/40' : 'hover:bg-slate-800'
                            }`}
                          >
                            <span className="mt-0.5 shrink-0">{iconFor(item.kind)}</span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate font-semibold text-slate-100">{item.title}</span>
                                <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-sky-300">
                                  {item.badge}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                                <InlineCodeText text={item.subtitle} />
                              </p>
                            </div>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/60 px-4 py-1.5 text-[10px] text-slate-500">
                <span>支持章节、案例、60 词术语大白话与技术雷达检索</span>
                <span className="font-mono">↑↓ 切换 · Enter 直达 · Esc 关闭</span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
