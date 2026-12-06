'use client';

import { useState, type ReactNode } from 'react';

interface WorkbenchShellProps {
  sidebar: ReactNode;
  content: ReactNode;
  labPanel: ReactNode;
}

export function WorkbenchShell({ sidebar, content, labPanel }: WorkbenchShellProps) {
  const [mobileTab, setMobileTab] = useState<'map' | 'lesson' | 'lab'>('lesson');

  return (
    <div className="mx-auto max-w-[1720px] px-3 py-4 lg:px-5">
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
          className={`${
            mobileTab === 'map' ? 'block' : 'hidden'
          } lg:sticky lg:top-[4.25rem] lg:col-span-2 lg:block lg:max-h-[calc(100vh-5.25rem)] lg:overflow-y-auto lg:pr-1`}
        >
          {sidebar}
        </aside>
        <section className={`${mobileTab === 'lesson' ? 'block' : 'hidden'} lg:col-span-5 lg:block`}>
          {content}
        </section>
        <section
          className={`${
            mobileTab === 'lab' ? 'block' : 'hidden'
          } lg:sticky lg:top-[4.25rem] lg:col-span-5 lg:block lg:max-h-[calc(100vh-5.25rem)] lg:overflow-y-auto`}
        >
          {labPanel}
        </section>
      </div>
    </div>
  );
}
