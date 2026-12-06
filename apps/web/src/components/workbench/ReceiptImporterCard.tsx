'use client';

import { Check, CheckCircle2, Copy, FileJson, Terminal, Upload, XCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { verifyCliReceiptJson, type VerifiedCliReceipt } from '@/lib/receipt/verify-receipt';

export function ReceiptImporterCard({
  expectedLabId,
  cliCommand,
  runtimeBadges = [],
  onVerified,
}: {
  expectedLabId?: string;
  cliCommand?: string;
  runtimeBadges?: string[];
  onVerified?: (receipt: VerifiedCliReceipt) => void | Promise<void>;
}) {
  const inputId = useId();
  const fileInputId = useId();
  const mountedRef = useRef(true);
  const [rawJson, setRawJson] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cmdCopied, setCmdCopied] = useState(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (mountedRef.current) {
        setRawJson(text);
        setResult(null);
      }
    } catch (err) {
      if (mountedRef.current) {
        setResult({
          ok: false,
          message: `读取收据文件失败：${err instanceof Error ? err.message : String(err)}`,
        });
      }
    } finally {
      event.target.value = '';
    }
  };

  const handleVerify = async () => {
    setBusy(true);
    try {
      const check = await verifyCliReceiptJson(rawJson, expectedLabId);
      if (!mountedRef.current) return;
      if (!check.ok) {
        setResult({ ok: false, message: check.error });
        return;
      }
      await onVerified?.(check.receipt);
      if (!mountedRef.current) return;
      setResult({
        ok: true,
        message: `验签通过：${check.receipt.labId}（${check.receipt.passed}/${check.receipt.total} 项断言全部通过），已同步至本地进度与 7 维能力雷达！`,
      });
      setRawJson('');
    } catch (err) {
      if (mountedRef.current) {
        setResult({
          ok: false,
          message: `同步进度失败：${err instanceof Error ? err.message : String(err)}`,
        });
      }
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-sky-200">
          <Terminal className="h-4 w-4 text-sky-400" />
          T3 生产级实战实验室 · 离线确定性验收与收据同步
        </span>
        {runtimeBadges.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {runtimeBadges.map((b) => (
              <span key={b} className="rounded bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] text-violet-200">
                {b}
              </span>
            ))}
          </div>
        )}
      </div>

      {cliCommand && (
        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-medium text-slate-200">
              Step 1：在本地环境或 GitHub Codespaces（~30s 启动）运行离线确定性验收命令
            </div>
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  void navigator.clipboard.writeText(cliCommand);
                  setCmdCopied(true);
                  setTimeout(() => {
                    if (mountedRef.current) setCmdCopied(false);
                  }, 1500);
                }
              }}
              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
            >
              {cmdCopied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              {cmdCopied ? '已复制' : '复制命令'}
            </button>
          </div>
          <pre className="overflow-x-auto rounded bg-slate-900 px-3 py-2 font-mono text-[11px] text-emerald-300">
            {cliCommand}
          </pre>
          <p className="text-[11px] text-slate-400">
            无需付费 API Key：CLI 自动加载 <code className="text-sky-300">agent_lab_sdk</code> 确定性测试替身跑通全部契约断言，并输出带 SHA-256 哈希的 JSON 收据。
          </p>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={inputId} className="block font-medium text-slate-200">
            Step 2：粘贴 agent-lab verify 导出的 JSON 收据（或选择 .json 文件）
          </label>
          <label
            htmlFor={fileInputId}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-slate-300 hover:border-sky-500/50 hover:text-sky-200"
          >
            <FileJson className="h-3.5 w-3.5 text-sky-400" />
            导入 .json 文件
            <input
              id={fileInputId}
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleFileChange(e)}
              className="sr-only"
            />
          </label>
        </div>
        <textarea
          id={inputId}
          value={rawJson}
          onChange={(e) => setRawJson(e.target.value)}
          rows={7}
          placeholder='{"schemaVersion": 1, "labId": "lab-03-04", "passed": 4, "total": 4, ...}'
          className="w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 font-mono text-[11px] text-slate-100"
        />
        <button
          type="button"
          disabled={busy || !rawJson.trim()}
          onClick={() => void handleVerify()}
          className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          <Upload className="h-3.5 w-3.5" />
          验签并同步进度
        </button>
      </div>

      {result && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 ${
            result.ok
              ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-200'
              : 'border-rose-500/40 bg-rose-950/20 text-rose-200'
          }`}
        >
          {result.ok ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          ) : (
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          )}
          <span>{result.message}</span>
        </div>
      )}
    </div>
  );
}
