'use client';

import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Eye,
  GraduationCap,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { InlineCodeText } from '@/components/ui/InlineCodeText';
import { INTERVIEW_QUESTIONS } from '@/lib/interview/questions';
import { PUBLIC_LLM_PROVIDERS } from '@/lib/proxy/providers';
import { byokKeyStore } from '@/store/key-store';

export function InterviewSimulator() {
  const [tierFilter, setTierFilter] = useState<'ALL' | 'L2' | 'L3' | 'L4'>('ALL');
  const [activeId, setActiveId] = useState(INTERVIEW_QUESTIONS[0].id);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [checkedRubrics, setCheckedRubrics] = useState<Record<string, number[]>>({});
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [aiFeedback, setAiFeedback] = useState<Record<string, string>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const filtered = useMemo(
    () =>
      tierFilter === 'ALL'
        ? INTERVIEW_QUESTIONS
        : INTERVIEW_QUESTIONS.filter((q) => q.tier === tierFilter),
    [tierFilter]
  );

  const activeQ = filtered.find((q) => q.id === activeId) ?? filtered[0] ?? INTERVIEW_QUESTIONS[0];
  const currentDraft = drafts[activeQ.id] ?? '';
  const currentChecked = checkedRubrics[activeQ.id] ?? [];
  const selfScore = Math.round((currentChecked.length / activeQ.rubricPoints.length) * 100);
  const revealed = Boolean(revealedIds[activeQ.id]);

  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setAiLoading(false);
    setAiError(null);
  }, [activeQ.id]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const toggleRubric = (idx: number) => {
    setCheckedRubrics((prev) => {
      const list = prev[activeQ.id] ?? [];
      const next = list.includes(idx) ? list.filter((i) => i !== idx) : [...list, idx];
      return { ...prev, [activeQ.id]: next };
    });
  };

  const requestByokCritique = async () => {
    const answer = currentDraft.trim();
    if (!answer) {
      setAiError('请先在上方作答框写下你的思路要点（哪怕 3 句话），再请 AI 面试官点评。');
      return;
    }

    const profile = byokKeyStore.getProfile();
    let provider = profile?.provider;
    let model = profile?.model;
    let apiKey = provider ? byokKeyStore.getKey(provider) ?? '' : '';
    if (!apiKey) {
      for (const p of PUBLIC_LLM_PROVIDERS) {
        const k = byokKeyStore.getKey(p.id);
        if (k) {
          provider = p.id;
          model = p.defaultModel;
          apiKey = k;
          break;
        }
      }
    }

    if (!provider || !apiKey) {
      setAiError(
        '当前未配置 BYOK 密钥：你依然可以免费使用右侧「零 Key 评分点自检 + 专家满分拆解」完成完整练习！如需 AI 面试官实时追问，可在任意章节实验区右上角点击钥匙图标配置 BYOK。'
      );
      return;
    }

    const targetQId = activeQ.id;
    setAiError(null);
    setAiLoading(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const resp = await fetch('/api/llm-proxy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-llm-provider': provider,
          'x-llm-api-key': apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: model || 'gpt-4o-mini',
          temperature: 0.3,
          max_tokens: 450,
          messages: [
            {
              role: 'system',
              content:
                '你是一位严苛但友善的 AI Agent 首席架构师面试官。请对照评分要点给候选人的回答打出 0-100 分，指出 1 个亮点、1 个漏掉的关键生产风险点，并提出 1 个犀利的二轮追问（控制在 220 字以内，只用行内单反引号）。',
            },
            {
              role: 'user',
              content: `面试题：${activeQ.title}\n评分要点：${activeQ.rubricPoints.join('；')}\n候选人回答：${answer}`,
            },
          ],
        }),
      });
      const raw = await resp.text();
      if (controller.signal.aborted || abortRef.current !== controller) return;
      if (!resp.ok) {
        setAiError(`AI 面试官接口返回 HTTP ${resp.status}，请检查 BYOK 密钥或额度。`);
        return;
      }
      let parsed: { choices?: Array<{ message?: { content?: string } }> };
      try {
        parsed = JSON.parse(raw) as { choices?: Array<{ message?: { content?: string } }> };
      } catch {
        setAiError('上游返回了非 JSON 响应，请检查所选 Provider 与模型配置。');
        return;
      }
      const content = parsed.choices?.[0]?.message?.content?.trim();
      if (!content) {
        setAiError('AI 面试官返回了空内容，请稍后重试。');
        return;
      }
      setAiFeedback((prev) => ({ ...prev, [targetQId]: content }));
    } catch (err) {
      if ((err as Error).name !== 'AbortError' && abortRef.current === controller) {
        setAiError(`网络异常：${err instanceof Error ? err.message : String(err)}`);
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setAiLoading(false);
      }
    }
  };

  const masteredCount = INTERVIEW_QUESTIONS.filter(
    (q) => (checkedRubrics[q.id]?.length ?? 0) >= q.rubricPoints.length
  ).length;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Question List */}
      <aside className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-4">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
            <GraduationCap className="h-4 w-4" />
            高频面试题库（{filtered.length} 题）
          </span>
          <span className="font-mono text-[11px] text-emerald-300">
            满分掌握 {masteredCount}/{INTERVIEW_QUESTIONS.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px]">
          {(['ALL', 'L2', 'L3', 'L4'] as const).map((tier) => (
            <button
              key={tier}
              type="button"
              onClick={() => {
                setTierFilter(tier);
                const first =
                  tier === 'ALL'
                    ? INTERVIEW_QUESTIONS[0]
                    : INTERVIEW_QUESTIONS.find((q) => q.tier === tier);
                if (first) setActiveId(first.id);
              }}
              className={`rounded-md px-2.5 py-1 font-mono transition ${
                tierFilter === tier
                  ? 'bg-sky-500 font-semibold text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tier === 'ALL' ? '全部' : tier}
            </button>
          ))}
        </div>

        <div className="max-h-[540px] space-y-1.5 overflow-y-auto pr-1">
          {filtered.map((q, idx) => {
            const isSelected = q.id === activeQ.id;
            const checkedLen = checkedRubrics[q.id]?.length ?? 0;
            const full = checkedLen >= q.rubricPoints.length;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => {
                  setActiveId(q.id);
                  setAiError(null);
                }}
                className={`block w-full rounded-lg border px-3 py-2 text-left text-xs transition ${
                  isSelected
                    ? 'border-sky-400 bg-sky-500/15 text-sky-100'
                    : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="text-sky-400">
                    Q{idx + 1} · {q.tier} · Stage {q.stage}
                  </span>
                  {full && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                </div>
                <div className="mt-1 line-clamp-2 font-medium leading-snug">{q.title}</div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right: Interactive Answer + Rubric + Expert Breakdown */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-8">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <span className="rounded bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] text-sky-300">
              {activeQ.tier} 架构师高频真题 · Stage {activeQ.stage}
            </span>
            <h2 className="mt-2 text-base font-bold leading-snug text-slate-50">{activeQ.title}</h2>
            <p className="mt-1 text-xs text-slate-400">{activeQ.scenario}</p>
          </div>
          <Link
            href={activeQ.chapterHref}
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] text-sky-300 hover:border-sky-500/50"
          >
            回看原章：{activeQ.chapterLabel}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        <div className="space-y-2">
          <label htmlFor="interview-answer" className="block text-xs font-semibold text-slate-200">
            你的白板/口述回答草稿（先自己想 30 秒再对标准答案，记忆留存提升 3 倍）：
          </label>
          <textarea
            id="interview-answer"
            value={currentDraft}
            onChange={(e) => setDrafts((p) => ({ ...p, [activeQ.id]: e.target.value }))}
            rows={4}
            placeholder="例如：我会先检查 OTel 里的 cached_tokens 命中率，确认系统提示词前缀有没有塞入时间戳或无序工具列表..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs leading-relaxed text-slate-100 placeholder-slate-500 outline-none focus:border-sky-500"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setRevealedIds((p) => ({ ...p, [activeQ.id]: !p[activeQ.id] }))}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-sky-400"
            >
              <Eye className="h-3.5 w-3.5" />
              {revealed ? '收起专家满分拆解' : '查看专家满分拆解 & 扣分红线'}
            </button>
            <button
              type="button"
              disabled={aiLoading}
              onClick={() => void requestByokCritique()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-500/20 disabled:opacity-50"
            >
              {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bot className="h-3.5 w-3.5" />}
              AI 面试官打分与追问（BYOK 可选）
            </button>
          </div>
          {aiError && (
            <div className="rounded-lg border border-amber-500/35 bg-amber-950/25 px-3 py-2 text-[11px] text-amber-200">
              {aiError}
            </div>
          )}
          {aiFeedback[activeQ.id] && (
            <div className="rounded-xl border border-sky-500/35 bg-sky-950/25 p-3.5 text-xs leading-relaxed text-sky-100">
              <div className="mb-1 inline-flex items-center gap-1 font-semibold text-sky-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI 架构面试官点评与二轮追问
              </div>
              <div className="whitespace-pre-wrap">
                <InlineCodeText text={aiFeedback[activeQ.id]} />
              </div>
            </div>
          )}
        </div>

        {/* Zero-key Rubric Self-Check */}
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-emerald-300">零 Key 结构化评分点自检（勾选你答到的要点）</span>
            <span className="font-mono font-bold text-sky-300">自评得分：{selfScore} / 100</span>
          </div>
          <div className="space-y-1.5">
            {activeQ.rubricPoints.map((pt, idx) => {
              const checked = currentChecked.includes(idx);
              return (
                <label
                  key={pt}
                  className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 transition ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-100'
                      : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRubric(idx)}
                    className="mt-0.5 h-3.5 w-3.5 accent-emerald-500"
                  />
                  <span>
                    <InlineCodeText text={pt} />
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* Expert Answer & Red Flags */}
        {revealed && (
          <div className="space-y-3 rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4 text-xs">
            <div>
              <div className="font-semibold text-emerald-300">资深 AI Agent 架构师满分回答范例</div>
              <p className="mt-1.5 leading-relaxed text-slate-200">
                <InlineCodeText text={activeQ.expertAnswer} />
              </p>
            </div>
            <div className="border-t border-emerald-500/20 pt-2.5">
              <div className="inline-flex items-center gap-1 font-semibold text-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                面试常见挂科红线（千万别这样答）
              </div>
              <ul className="mt-1.5 list-disc space-y-1 pl-5 text-rose-200/90">
                {activeQ.redFlags.map((flag) => (
                  <li key={flag}>
                    <InlineCodeText text={flag} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
