'use client';

import { CheckCircle2, KeyRound, Loader2, ShieldAlert, Wifi, X, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PUBLIC_LLM_PROVIDERS } from '@/lib/proxy/providers';
import { IS_STATIC_EXPORT } from '@/lib/runtime/base-path';
import { byokKeyStore, type ByokProvider } from '@/store/key-store';

export interface ByokSelection {
  provider: ByokProvider;
  model: string;
  apiKey: string;
}

const PUBLIC_PROVIDERS = PUBLIC_LLM_PROVIDERS;

export function ByokSettingsDialog({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (sel: ByokSelection) => void;
}) {
  const [provider, setProvider] = useState<ByokProvider>('openai');
  const [model, setModel] = useState('gpt-4o-mini');
  const [apiKey, setApiKey] = useState('');
  const [persistLocal, setPersistLocal] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  const pingAbortRef = useRef<AbortController | null>(null);
  const pingSeqRef = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const cancelPendingPing = () => {
    pingSeqRef.current += 1;
    pingAbortRef.current?.abort();
    pingAbortRef.current = null;
    setPinging(false);
  };

  useEffect(() => {
    if (!open) {
      cancelPendingPing();
      return;
    }
    const savedProfile = byokKeyStore.getProfile();
    const matchedMeta = savedProfile
      ? PUBLIC_PROVIDERS.find((p) => p.id === savedProfile.provider)
      : undefined;
    const nextProvider: ByokProvider = matchedMeta ? matchedMeta.id : 'openai';
    const meta = matchedMeta ?? PUBLIC_PROVIDERS[0];
    setProvider(nextProvider);
    setModel(matchedMeta && savedProfile?.model ? savedProfile.model : meta?.defaultModel ?? 'gpt-4o-mini');
    setApiKey(byokKeyStore.getKey(nextProvider) ?? '');
    setPersistLocal(byokKeyStore.isPersistedLocally(nextProvider));
    setPingResult(null);
    return () => {
      cancelPendingPing();
    };
  }, [open]);

  if (!open || !mounted || typeof document === 'undefined' || !document.body) return null;

  const handleProviderChange = (next: ByokProvider) => {
    cancelPendingPing();
    setProvider(next);
    const meta = PUBLIC_PROVIDERS.find((p) => p.id === next);
    if (meta) setModel(meta.defaultModel);
    setApiKey(byokKeyStore.getKey(next) ?? '');
    setPersistLocal(byokKeyStore.isPersistedLocally(next));
    setPingResult(null);
  };

  const handlePing = async () => {
    const trimmedKey = apiKey.trim();
    const trimmedModel = model.trim();
    if (!trimmedKey) {
      setPingResult({ ok: false, msg: '请先输入 API Key 再测试连通性。' });
      return;
    }
    if (!trimmedModel) {
      setPingResult({ ok: false, msg: '请先填写模型名称再测试连通性。' });
      return;
    }
    cancelPendingPing();
    const seq = ++pingSeqRef.current;
    const controller = new AbortController();
    pingAbortRef.current = controller;
    setPinging(true);
    setPingResult(null);
    const started = performance.now();
    try {
      const res = await fetch('/api/llm-proxy', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'content-type': 'application/json',
          'x-llm-provider': provider,
          'x-llm-api-key': trimmedKey,
        },
        body: JSON.stringify({
          model: trimmedModel,
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 16,
        }),
      });
      if (seq !== pingSeqRef.current) return;
      const elapsed = Math.round(performance.now() - started);
      if (res.ok) {
        setPingResult({ ok: true, msg: `连通正常 · ${provider}/${trimmedModel} (${elapsed}ms)` });
      } else {
        let detail = '鉴权或模型名称异常';
        try {
          const data = (await res.json()) as { error?: unknown; message?: unknown };
          if (typeof data.error === 'string' && data.error.trim()) detail = data.error.trim().slice(0, 160);
          else if (typeof data.message === 'string' && data.message.trim()) detail = data.message.trim().slice(0, 160);
        } catch {
          // non-JSON upstream error body; avoid dumping raw HTML
        }
        if (seq !== pingSeqRef.current) return;
        setPingResult({ ok: false, msg: `HTTP ${res.status}：${detail}` });
      }
    } catch (err) {
      if (seq !== pingSeqRef.current) return;
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setPingResult({ ok: false, msg: err instanceof Error ? err.message : '网络请求失败' });
    } finally {
      if (seq === pingSeqRef.current) {
        pingAbortRef.current = null;
        setPinging(false);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedKey = apiKey.trim();
    const trimmedModel = model.trim() || 'gpt-4o-mini';
    byokKeyStore.saveKey(provider, trimmedKey, persistLocal);
    byokKeyStore.saveProfile({ provider, model: trimmedModel }, persistLocal);
    onSave({ provider, model: trimmedModel, apiKey: trimmedKey });
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="byok-dialog-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 id="byok-dialog-title" className="inline-flex items-center gap-2 text-base font-semibold text-slate-100">
            <KeyRound className="h-4 w-4 text-sky-400" />
            BYOK 真实模型设置（仅客户端保存）
          </h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-200" aria-label="关闭">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-sm">
          <div>
            <label className="block text-xs text-slate-400">主流白名单厂商</label>
            <select
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as ByokProvider)}
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
            >
              {PUBLIC_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400">模型名称</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400">API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100"
            />
          </div>

          <label className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-950/20 p-2.5 text-xs text-amber-200">
            <input
              type="checkbox"
              checked={persistLocal}
              onChange={(e) => setPersistLocal(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              记住到 localStorage（默认仅存 sessionStorage，关闭标签页即销毁；公用电脑请勿勾选）
            </span>
          </label>

          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <ShieldAlert className="h-3.5 w-3.5 text-emerald-400" />
            公网代理严格无状态、零日志，仅通过请求头透传至官方白名单域名。
          </p>

          {IS_STATIC_EXPORT && (
            <div className="rounded-md border border-sky-500/35 bg-sky-950/30 p-2.5 text-xs leading-relaxed text-sky-200">
              当前部署在 <strong>GitHub Pages 纯静态托管</strong> 环境，服务端代理 <code className="text-sky-300">/api/llm-proxy</code> 不可用。所有 31 章课程、「零Key模拟」浏览器 Python 沙箱、「只读回放」、5.0 工程实验室与 8 种零流量氛围音均 100% 免费可用；如需连接真实模型 API，请在本地运行 <code className="text-sky-300">pnpm dev</code> 或部署至 Vercel。
            </div>
          )}

          {pingResult && (
            <div
              className={`flex items-start gap-1.5 rounded-md border px-2.5 py-2 text-xs ${
                pingResult.ok
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
              }`}
            >
              {pingResult.ok ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              )}
              <span className="break-all">{pingResult.msg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              disabled={pinging}
              onClick={() => void handlePing()}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-950/20 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-950/40 disabled:opacity-50"
            >
              {pinging ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wifi className="h-3.5 w-3.5" />}
              {pinging ? '测试中...' : '测试连通性'}
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
              >
                取消
              </button>
              <button
                type="submit"
                className="rounded-md bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
              >
                保存设置
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
