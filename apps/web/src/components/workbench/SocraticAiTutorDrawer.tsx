'use client';

import { Bot, KeyRound, Loader2, Send, Sparkles, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import type { ByokSelection } from './ByokSettingsDialog';

export interface SocraticAiTutorDrawerProps {
  open: boolean;
  onClose: () => void;
  labId: string;
  code: string;
  failedSummary: string | null;
  byok: ByokSelection | null;
  onOpenByok: () => void;
}

interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const QUICK_PROMPTS = [
  '帮我看看这段代码哪里逻辑偏了（别直接剧透答案）',
  '用 C# / .NET 工程师的视角解释当前报错和概念',
  '给我下一步最小的 1 个排查思路',
] as const;

const SYSTEM_PROMPT = `你是 AgentCraft 的「苏格拉底式 AI 助教」，专门辅导从 0 基础小白或 C#/.NET 工程师转型到 AI Agent 架构师的学员。
严格遵守以下教学铁律：
1. 绝不直接贴出完整可复制的最终答案代码，只给启发式提问、定位线索或 1-2 行伪代码提示。
2. 遇到任何专业术语（如 KV Cache、ReAct、RRF、WAL、Sidecar 等），必须用一句大白话生活比喻或 C#/.NET 类比解释清楚。
3. 每次回复控制在 180 字以内，条理清晰，行内代码只用单反引号（不要用三反引号代码块），结尾给出一个引导学员自己动手修改的小问题。`;

export function SocraticAiTutorDrawer({
  open,
  onClose,
  labId,
  code,
  failedSummary,
  byok,
  onOpenByok,
}: SocraticAiTutorDrawerProps) {
  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setMessages([]);
    setErrorMsg(null);
  }, [labId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const askTutor = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || loading || !byok) return;

    const userMsg: TutorMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: q,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const snippet = code.length > 2600 ? `${code.slice(0, 2600)}\n# ...(代码已截断)` : code;
    const contextBlock = [
      `当前实验 ID：${labId}`,
      failedSummary ? `最近一次运行失败信息：${failedSummary}` : '当前尚未出现运行报错（或已全部通过）。',
      `学员当前编辑区代码：\n\`\`\`python\n${snippet}\n\`\`\``,
    ].join('\n\n');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'x-llm-provider': byok.provider,
      'x-llm-api-key': byok.apiKey,
    };

    try {
      const resp = await fetch('/api/llm-proxy', {
        method: 'POST',
        headers,
        signal: controller.signal,
        body: JSON.stringify({
          model: byok.model,
          temperature: 0.3,
          max_tokens: 450,
          messages: [
            { role: 'system', content: `${SYSTEM_PROMPT}\n\n【当前实验上下文】\n${contextBlock}` },
            ...nextHistory.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          ],
        }),
      });

      const rawText = await resp.text();
      if (controller.signal.aborted || abortRef.current !== controller) return;
      if (!resp.ok) {
        let detail = `上游返回 HTTP ${resp.status}`;
        try {
          const parsed = JSON.parse(rawText) as { error?: string | { message?: string } };
          if (typeof parsed.error === 'string') detail = parsed.error;
          else if (parsed.error?.message) detail = parsed.error.message;
        } catch {
          // keep default detail
        }
        setErrorMsg(`助教调用失败：${detail}`);
        return;
      }

      const data = JSON.parse(rawText) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      if (controller.signal.aborted || abortRef.current !== controller) return;
      const reply = data.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        setErrorMsg('模型返回了空内容，请稍后再试或检查所选模型名称。');
        return;
      }
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', content: reply },
      ]);
    } catch (err) {
      if ((err as Error).name === 'AbortError' || abortRef.current !== controller) return;
      setErrorMsg(`网络异常：${err instanceof Error ? err.message : String(err)}`);
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setLoading(false);
      }
    }
  };

  if (!open || !mounted || typeof document === 'undefined' || !document.body) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="socratic-tutor-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-slate-700 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h2
              id="socratic-tutor-title"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-100"
            >
              <Bot className="h-4 w-4 text-sky-400" />
              苏格拉底 AI 助教（启发不剧透）
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              实验 <span className="font-mono text-sky-300">{labId}</span> · 无状态直通，不保存 Key
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭 AI 助教"
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
          {!byok ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-3">
              <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                <Sparkles className="h-4 w-4 text-amber-300" />
                零 Key 也能通关，配置 BYOK 可解锁自由追问
              </div>
              <p className="leading-relaxed text-slate-300">
                你在实验区点击「零Key模拟」运行报错时，系统已内置<strong>免费的离线苏格拉底诊断引擎</strong>。
                如果你想把当前代码和疑问直接发给大模型进行一对一启发式追问（附带大白话与 C# 类比），只需配置你自己的 API Key。
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenByok();
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-sky-400"
              >
                <KeyRound className="h-3.5 w-3.5" />
                去配置自带密钥（BYOK）
              </button>
            </div>
          ) : (
            <>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] text-slate-300">
                已连接 <span className="font-mono text-emerald-300">{byok.provider}</span> /{' '}
                <span className="font-mono text-sky-300">{byok.model}</span>
                {failedSummary && (
                  <div className="mt-1 truncate text-amber-300">
                    已自动附带最近失败上下文：<InlineCodeText text={failedSummary} />
                  </div>
                )}
              </div>

              {messages.length === 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-slate-400">小白快捷提问（点击即发）：</div>
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={loading}
                      onClick={() => void askTutor(prompt)}
                      className="block w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-left text-slate-200 transition hover:border-sky-500/40 hover:bg-slate-800/70 disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg px-3 py-2.5 leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-6 border border-sky-500/30 bg-sky-950/40 text-sky-100'
                      : 'mr-4 border border-slate-700/80 bg-slate-950/85 text-slate-200'
                  }`}
                >
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                    {m.role === 'user' ? '你的提问' : '苏格拉底助教'}
                  </div>
                  <div className="whitespace-pre-wrap">
                    <InlineCodeText text={m.content} />
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center justify-between rounded-lg border border-sky-500/25 bg-sky-950/20 px-3 py-2 text-sky-200">
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    助教正在结合你的代码构思启发提示...
                  </span>
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="inline-flex items-center gap-1 rounded border border-rose-500/40 px-2 py-0.5 text-[10px] text-rose-300 hover:bg-rose-950/40"
                  >
                    <Square className="h-2.5 w-2.5" />
                    停止
                  </button>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-lg border border-rose-500/35 bg-rose-950/30 px-3 py-2 text-rose-200">
                  {errorMsg}
                </div>
              )}
            </>
          )}
        </div>

        {byok && (
          <form
            className="border-t border-slate-800 bg-slate-950/70 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void askTutor(input);
            }}
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="输入你的疑惑（例如：为什么这里要加 tool_call_id？）"
                className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="发送给 AI 助教"
                className="inline-flex items-center gap-1 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                发送
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
