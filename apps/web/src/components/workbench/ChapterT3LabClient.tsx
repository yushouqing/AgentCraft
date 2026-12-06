'use client';

import { Check, Code2, Copy, Terminal } from 'lucide-react';
import { useState } from 'react';
import type { T3SourceFile } from '@/lib/content/t3-sources';
import type { VerifiedCliReceipt } from '@/lib/receipt/verify-receipt';
import { getAgentCraftDb } from '@/store/db';
import { notifyProgressUpdated } from './InteractiveSidebar';
import { ReceiptImporterCard } from './ReceiptImporterCard';

export function ChapterT3LabClient({
  chapterId,
  labId,
  cliCommand,
  runtimeBadges,
  sourceFiles = [],
}: {
  chapterId: string;
  labId: string;
  cliCommand: string;
  runtimeBadges: string[];
  sourceFiles?: T3SourceFile[];
}) {
  const [view, setView] = useState<'code' | 'verify'>(sourceFiles.length > 0 ? 'code' : 'verify');
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleVerified = async (receipt: VerifiedCliReceipt) => {
    const db = getAgentCraftDb();
    const now = new Date().toISOString();
    await db.transaction('rw', db.labSubmissions, db.chapterProgress, async () => {
      await db.labSubmissions.put({
        labId: receipt.labId,
        codeFiles: {},
        passedAssertions: receipt.passed,
        totalAssertions: receipt.total,
        verifiedVia: 'cli_receipt',
        receiptHash: receipt.receiptHash,
        updatedAt: now,
      });
      await db.chapterProgress.put({
        chapterId,
        status: 'completed',
        lastVisitedAt: now,
      });
    });
    notifyProgressUpdated();
  };

  const activeFile = sourceFiles[activeFileIdx] ?? sourceFiles[0];

  return (
    <div className="flex flex-col gap-3">
      {sourceFiles.length > 0 && (
        <div role="tablist" aria-label="T3 实验室视图切换" className="flex gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 p-1.5 text-xs">
          <button
            type="button"
            role="tab"
            aria-selected={view === 'code'}
            onClick={() => setView('code')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition ${
              view === 'code'
                ? 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            源码与单测精读（{sourceFiles.length} 文件）
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === 'verify'}
            onClick={() => setView('verify')}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 font-medium transition ${
              view === 'verify'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            CLI 离线验收与收据同步
          </button>
        </div>
      )}

      {view === 'code' && activeFile ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <div className="flex flex-wrap gap-1.5">
              {sourceFiles.map((f, idx) => (
                <button
                  key={f.relPath}
                  type="button"
                  onClick={() => setActiveFileIdx(idx)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                    idx === activeFileIdx
                      ? 'bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  void navigator.clipboard.writeText(activeFile.content);
                  setCopiedCode(true);
                  setTimeout(() => setCopiedCode(false), 1500);
                }
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
            >
              {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              {copiedCode ? '已复制' : '复制源码'}
            </button>
          </div>

          <div className="mt-2 font-mono text-[10px] text-slate-400">{activeFile.relPath}</div>
          <pre className="mt-2 max-h-[520px] overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
            <code>{activeFile.content}</code>
          </pre>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/15 px-3 py-2 text-[11px] text-emerald-200">
            <span>读完核心源码与契约测试后，切换到「CLI 离线验收」运行本地命令同步进度。</span>
            <button
              type="button"
              onClick={() => setView('verify')}
              className="rounded bg-emerald-500 px-2.5 py-1 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              去验收并导入收据 →
            </button>
          </div>
        </div>
      ) : (
        <ReceiptImporterCard
          expectedLabId={labId}
          cliCommand={cliCommand}
          runtimeBadges={runtimeBadges}
          onVerified={handleVerified}
        />
      )}
    </div>
  );
}
