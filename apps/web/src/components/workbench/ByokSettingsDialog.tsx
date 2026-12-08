'use client';

import { KeyRound, ShieldAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { byokKeyStore, type ByokProvider } from '@/store/key-store';

export interface ByokSelection {
  provider: ByokProvider;
  model: string;
  apiKey: string;
}

const PUBLIC_PROVIDERS: Array<{ id: ByokProvider; label: string; defaultModel: string }> = [
  { id: 'openai', label: 'OpenAI (api.openai.com)', defaultModel: 'gpt-4o-mini' },
  { id: 'deepseek', label: 'DeepSeek (api.deepseek.com)', defaultModel: 'deepseek-chat' },
  { id: 'anthropic', label: 'Anthropic (api.anthropic.com)', defaultModel: 'claude-sonnet-4-5' },
  { id: 'gemini', label: 'Google Gemini (OpenAI 兼容)', defaultModel: 'gemini-2.5-flash' },
  { id: 'openrouter', label: 'OpenRouter (openrouter.ai)', defaultModel: 'openai/gpt-4o-mini' },
];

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

  useEffect(() => {
    if (!open) return;
    const savedProfile = byokKeyStore.getProfile();
    const nextProvider: ByokProvider = savedProfile?.provider ?? 'openai';
    const meta = PUBLIC_PROVIDERS.find((p) => p.id === nextProvider);
    setProvider(nextProvider);
    setModel(savedProfile?.model ?? meta?.defaultModel ?? 'gpt-4o-mini');
    setApiKey(byokKeyStore.getKey(nextProvider) ?? '');
    setPersistLocal(byokKeyStore.isPersistedLocally(nextProvider));
  }, [open]);

  if (!open) return null;

  const handleProviderChange = (next: ByokProvider) => {
    setProvider(next);
    const meta = PUBLIC_PROVIDERS.find((p) => p.id === next);
    if (meta) setModel(meta.defaultModel);
    setApiKey(byokKeyStore.getKey(next) ?? '');
    setPersistLocal(byokKeyStore.isPersistedLocally(next));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    byokKeyStore.saveKey(provider, apiKey, persistLocal);
    byokKeyStore.saveProfile({ provider, model }, persistLocal);
    onSave({ provider, model, apiKey });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h3 className="inline-flex items-center gap-2 text-base font-semibold text-slate-100">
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

          <div className="flex justify-end gap-2 pt-2">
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
        </form>
      </div>
    </div>
  );
}
