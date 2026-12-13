'use client';

import { Check, Code2, Copy, FlaskConical, Terminal } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { T3BrowserMicroChallenge } from '@/lib/content/t3-browser-challenges';
import type { T3SourceFile } from '@/lib/content/t3-sources';
import type { VerifiedCliReceipt } from '@/lib/receipt/verify-receipt';
import { getAgentCraftDb } from '@/store/db';
import { ChapterLabClient } from './ChapterLabClient';
import { notifyProgressUpdated } from './InteractiveSidebar';
import { ReceiptImporterCard } from './ReceiptImporterCard';

export function ChapterT3LabClient({
  chapterId,
  labId,
  cliCommand,
  runtimeBadges,
  sourceFiles = [],
  browserChallenge,
  interactiveSandbox,
}: {
  chapterId: string;
  labId: string;
  cliCommand: string;
  runtimeBadges: string[];
  sourceFiles?: T3SourceFile[];
  browserChallenge?: T3BrowserMicroChallenge;
  interactiveSandbox?: ReactNode;
}) {
  const hasBrowserMode = Boolean(interactiveSandbox || browserChallenge);
  const [view, setView] = useState<'browser' | 'code' | 'verify'>(
    hasBrowserMode ? 'browser' : sourceFiles.length > 0 ? 'code' : 'verify'
  );
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleVerified = async (receipt: VerifiedCliReceipt) => {
    const db = getAgentCraftDb();
    const now = new Date().toISOString();
    await db.transaction('rw', db.labSubmissions, db.chapterProgress, async () => {
      const existing = await db.labSubmissions.get(receipt.labId);
      await db.labSubmissions.put({
        labId: receipt.labId,
        codeFiles: existing?.codeFiles ?? {},
        passedAssertions: receipt.passed,
        totalAssertions: receipt.total,
        verifiedVia: 'cli_receipt',
        solvedMode: existing?.solvedMode,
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
      {(hasBrowserMode || sourceFiles.length > 0) && (
        <div
          role="tablist"
          aria-label="T3 实验室视图切换"
          className="flex flex-wrap gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 p-1.5 text-xs"
        >
          {hasBrowserMode && (
            <button
              type="button"
              role="tab"
              aria-selected={view === 'browser'}
              onClick={() => setView('browser')}
              title="无需安装任何本地环境，直接在浏览器里动手通关核心算法"
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition ${
                view === 'browser'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" />
              {interactiveSandbox ? '浏览器交互沙盘' : '浏览器微挑战'}
            </button>
          )}
          {sourceFiles.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={view === 'code'}
              onClick={() => setView('code')}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition ${
                view === 'code'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              源码与单测（{sourceFiles.length}）
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={view === 'verify'}
            onClick={() => setView('verify')}
            title="可在自己电脑终端或 GitHub Codespaces 运行完整企业工程测试并同步收据"
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 font-medium transition ${
              view === 'verify'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            CLI 离线验收与收据同步
          </button>
        </div>
      )}

      {view === 'browser' && interactiveSandbox ? (
        interactiveSandbox
      ) : view === 'browser' && browserChallenge ? (
        <div className="space-y-2">
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-3.5 py-2.5 text-[11px] text-emerald-100">
            <div className="font-semibold text-emerald-300">{browserChallenge.title}</div>
            <p className="mt-0.5 text-slate-300">
              {browserChallenge.plainGoal}（零本地配置，直接点「零Key模拟」验证；如需完整工程单测可切换上方「源码与单测 / CLI 验收」。）
            </p>
          </div>
          <ChapterLabClient
            key={`micro-${chapterId}-${labId}`}
            chapterId={chapterId}
            labId={labId}
            starterCode={browserChallenge.starterCode}
            challengeCode={browserChallenge.challengeCode}
            challengeHints={browserChallenge.challengeHints}
            enableReplay={false}
          />
        </div>
      ) : view === 'code' && activeFile ? (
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
                  void navigator.clipboard
                    .writeText(activeFile.content)
                    .then(() => {
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 1500);
                    })
                    .catch(() => {});
                }
              }}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
            >
              {copiedCode ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              {copiedCode ? '已复制' : '复制源码'}
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
            <span>{activeFile.relPath}</span>
            <span className="uppercase text-sky-400">{activeFile.language}</span>
          </div>
          <pre className="mt-2 max-h-[520px] overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
            {activeFile.highlightedHtml ? (
              <code dangerouslySetInnerHTML={{ __html: activeFile.highlightedHtml }} />
            ) : (
              <code>{activeFile.content}</code>
            )}
          </pre>

          <details className="mt-3 rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-[11px] text-slate-300">
            <summary className="cursor-pointer font-medium text-sky-300">
              1 分钟离线环境指引（Windows PowerShell / macOS / GitHub Codespaces）
            </summary>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-slate-400">
              <li>
                安装极速 Python 包管理器 <code className="text-slate-200">uv</code>：Windows PowerShell 运行{' '}
                <code className="text-sky-300">powershell -ExecutionPolicy ByPass -c &quot;irm https://astral.sh/uv/install.ps1 | iex&quot;</code>
              </li>
              <li>
                克隆仓库后直接在根目录运行右侧 <code className="text-emerald-300">uv --directory labs run agent-lab verify ...</code>，自动隔离创建 Python 3.12 虚拟环境，不污染全局环境。
              </li>
              <li>
                零本地配置备选：在 GitHub 仓库页点击 <strong>Code → Codespaces</strong>，内置环境已预装 Python 3.12、uv 与 .NET 9 SDK。
              </li>
            </ol>
          </details>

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
