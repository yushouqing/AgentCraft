'use client';

import { Code2, Compass } from 'lucide-react';
import { useState } from 'react';
import {
  KnowledgeConstellation,
  type MapCaseRef,
  type MapChapterNode,
  type MapGlossaryRef,
} from './KnowledgeConstellation';
import { LineByLineCodeDissector } from './LineByLineCodeDissector';

export function MapHubClient({
  chapters,
  glossaryRefs,
  caseRefs,
}: {
  chapters: MapChapterNode[];
  glossaryRefs: MapGlossaryRef[];
  caseRefs: MapCaseRef[];
}) {
  const [tab, setTab] = useState<'constellation' | 'dissector'>('constellation');

  return (
    <div className="space-y-5">
      <div
        role="tablist"
        aria-label="知识星云与代码解剖切换"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'constellation'}
          onClick={() => setTab('constellation')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition ${
            tab === 'constellation'
              ? 'bg-sky-500 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Compass className="h-4 w-4" />
          31 章全景知识星云图谱（点击高亮因果依赖链）
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'dissector'}
          onClick={() => setTab('dissector')}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 font-semibold transition ${
            tab === 'dissector'
              ? 'bg-amber-400 text-slate-950'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Code2 className="h-4 w-4" />
          小白逐行代码 X 光手术台（点哪行讲哪行 + 删行后果）
        </button>
      </div>

      {tab === 'constellation' ? (
        <KnowledgeConstellation
          chapters={chapters}
          glossaryRefs={glossaryRefs}
          caseRefs={caseRefs}
        />
      ) : (
        <LineByLineCodeDissector />
      )}
    </div>
  );
}
