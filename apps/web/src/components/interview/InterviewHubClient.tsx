'use client';

import { Code2, GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { DotNetScaffoldGenerator } from './DotNetScaffoldGenerator';
import { InterviewSimulator } from './InterviewSimulator';

export function InterviewHubClient() {
  const [tab, setTab] = useState<'interview' | 'scaffold'>('interview');

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="面试与企业脚手架切换"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'interview'}
          onClick={() => setTab('interview')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition ${
            tab === 'interview'
              ? 'bg-violet-500 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          架构师模拟面试 & 晋升答辩（15 道高频真题）
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'scaffold'}
          onClick={() => setTab('scaffold')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition ${
            tab === 'scaffold'
              ? 'bg-sky-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Code2 className="h-4 w-4" />
          .NET 9 × Python 企业融合脚手架生成器
        </button>
      </div>

      {tab === 'interview' ? <InterviewSimulator /> : <DotNetScaffoldGenerator />}
    </div>
  );
}
