'use client';

import { Columns3, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

interface WorkbenchShellProps {
  sidebar: ReactNode;
  content: ReactNode;
  labPanel: ReactNode;
}

type DesktopFocusMode = 'balanced' | 'read' | 'lab';

const STORAGE_SIDEBAR_KEY = 'agentcraft:ui:sidebar_collapsed';
const STORAGE_FOCUS_KEY = 'agentcraft:ui:desktop_focus';

export function WorkbenchShell({ sidebar, content, labPanel }: WorkbenchShellProps) {
  const [mobileTab, setMobileTab] = useState<'map' | 'lesson' | 'lab'>('lesson');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState<DesktopFocusMode>('balanced');
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    try {
      const savedCollapsed = window.localStorage.getItem(STORAGE_SIDEBAR_KEY);
      if (savedCollapsed === '1') setSidebarCollapsed(true);
      const savedFocus = window.localStorage.getItem(STORAGE_FOCUS_KEY) as DesktopFocusMode | null;
      if (savedFocus === 'balanced' || savedFocus === 'read' || savedFocus === 'lab') {
        setFocusMode(savedFocus);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100))));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleSidebar = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      window.localStorage.setItem(STORAGE_SIDEBAR_KEY, next ? '1' : '0');
    } catch {
      // ignore
    }
  };

  const changeFocus = (mode: DesktopFocusMode) => {
    setFocusMode(mode);
    try {
      window.localStorage.setItem(STORAGE_FOCUS_KEY, mode);
    } catch {
      // ignore
    }
  };

  const contentSpan = sidebarCollapsed
    ? focusMode === 'read'
      ? 'lg:col-span-8'
      : focusMode === 'lab'
        ? 'lg:col-span-4'
        : 'lg:col-span-6'
    : focusMode === 'read'
      ? 'lg:col-span-6'
      : focusMode === 'lab'
        ? 'lg:col-span-4'
        : 'lg:col-span-5';

  const labSpan = sidebarCollapsed
    ? focusMode === 'read'
      ? 'lg:col-span-4'
      : focusMode === 'lab'
        ? 'lg:col-span-8'
        : 'lg:col-span-6'
    : focusMode === 'read'
      ? 'lg:col-span-4'
      : focusMode === 'lab'
        ? 'lg:col-span-6'
        : 'lg:col-span-5';

  return (
    <div className="mx-auto max-w-[1720px] px-3 py-4 lg:px-5">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-14 z-30 h-0.5 bg-sky-400/90 transition-[width] duration-150"
        style={{ width: `${scrollPct}%` }}
      />

      <div className="mb-3 hidden items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/50 px-3 py-1.5 text-[11px] lg:flex">
        <button
          type="button"
          onClick={toggleSidebar}
          className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
        >
          {sidebarCollapsed ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
          {sidebarCollapsed ? '展开章节目录' : '折叠目录（拓宽阅读/代码区）'}
        </button>

        <div className="flex items-center gap-1.5">
          <Columns3 className="h-3.5 w-3.5 text-slate-500" />
          {(
            [
              { key: 'balanced', label: '均衡双栏' },
              { key: 'read', label: '专注阅读' },
              { key: 'lab', label: '专注实验' },
            ] as const
          ).map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => changeFocus(m.key)}
              className={`rounded px-2 py-0.5 font-medium transition ${
                focusMode === m.key
                  ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
          <span className="ml-2 font-mono text-[10px] text-slate-500">阅读进度 {scrollPct}%</span>
        </div>
      </div>

      <div className="mb-3 flex gap-1.5 lg:hidden" role="tablist" aria-label="移动端工作台视图切换">
        {(
          [
            { key: 'map', label: '学习地图' },
            { key: 'lesson', label: '课程与案例' },
            { key: 'lab', label: '交互实验室' },
          ] as const
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={mobileTab === t.key}
            onClick={() => setMobileTab(t.key)}
            className={`flex-1 rounded-md py-2 text-xs font-medium ${
              mobileTab === t.key ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        <aside
          className={`${mobileTab === 'map' ? 'block' : 'hidden'} ${
            sidebarCollapsed ? 'lg:hidden' : 'lg:sticky lg:top-[4.25rem] lg:col-span-2 lg:block lg:max-h-[calc(100vh-5.25rem)] lg:overflow-y-auto lg:pr-1'
          }`}
        >
          {sidebar}
        </aside>
        <section className={`${mobileTab === 'lesson' ? 'block' : 'hidden'} ${contentSpan} lg:block`}>
          {content}
        </section>
        <section
          className={`${
            mobileTab === 'lab' ? 'block' : 'hidden'
          } lg:sticky lg:top-[4.25rem] ${labSpan} lg:block lg:max-h-[calc(100vh-5.25rem)] lg:overflow-y-auto`}
        >
          {labPanel}
        </section>
      </div>
    </div>
  );
}
