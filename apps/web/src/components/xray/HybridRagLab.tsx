'use client';

import { CheckCircle2, Database, Search, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { recordT1LabCompletion } from '@/lib/progress/record-t1-completion';

interface PolicyChunk {
  id: string;
  rawText: string;
  contextPrefix: string;
  denseScore: number; // simulated semantic cosine score for PROMO-BF26 query
  isGroundTruth: boolean;
}

const CORPUS: PolicyChunk[] = [
  {
    id: 'chunk-1',
    rawText: '满 1000 减 150，且本活动不支持与生鲜直降券叠加使用，退款时按实付比例分摊。',
    contextPrefix: '[文档: 2026 黑五大促政策 | 活动码: PROMO-BF26 | 适用对象: VIP 会员满减叠加规则]',
    denseScore: 0.62,
    isGroundTruth: true,
  },
  {
    id: 'chunk-2',
    rawText: '生鲜品类支持 48 小时坏果包赔，普通生鲜直降券可单独用于自营果蔬订单。',
    contextPrefix: '[文档: 生鲜售后与优惠券说明 | 适用对象: 全体普通买家]',
    denseScore: 0.84,
    isGroundTruth: false,
  },
  {
    id: 'chunk-3',
    rawText: 'VIP 会员全年享有 12 次免运费特权，跨境保税商品满 299 元免基础关税。',
    contextPrefix: '[文档: VIP 会员权益总则 | 适用对象: VIP 年卡会员]',
    denseScore: 0.78,
    isGroundTruth: false,
  },
  {
    id: 'chunk-4',
    rawText: '促销大促期间，普通满 300 减 30 跨店满减券可与店铺无门槛红包叠加。',
    contextPrefix: '[文档: 日常跨店满减通用规则 | 活动码: PROMO-DAILY]',
    denseScore: 0.81,
    isGroundTruth: false,
  },
  {
    id: 'chunk-5',
    rawText: '黑五海外仓预售定金一经支付，尾款阶段未按期支付将按平台规则自动取消。',
    contextPrefix: '[文档: 黑五海外仓预售规则 | 活动码: PROMO-BF-PRE]',
    denseScore: 0.71,
    isGroundTruth: false,
  },
];

const QUERY_TOKENS = ['promo-bf26', '黑五', 'vip', '满减', '生鲜', '叠加'];

function computeBm25Score(text: string): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const tok of QUERY_TOKENS) {
    if (lower.includes(tok)) {
      // Exact promo code gets highest IDF weight
      score += tok === 'promo-bf26' ? 6.5 : 1.6;
    }
  }
  return Number(score.toFixed(2));
}

export function HybridRagLab({
  chapterId = 'ch-02-04',
  labId = 'lab-02-04',
}: {
  chapterId?: string;
  labId?: string;
}) {
  const [useContextualPrefix, setUseContextualPrefix] = useState(false);
  const [mode, setMode] = useState<'dense' | 'bm25' | 'hybrid_rrf'>('dense');
  const [rrfK, setRrfK] = useState(60);
  const [verified, setVerified] = useState(false);

  const ranked = useMemo(() => {
    const docs = CORPUS.map((c) => {
      const indexedText = useContextualPrefix ? `${c.contextPrefix} ${c.rawText}` : c.rawText;
      const bm25 = computeBm25Score(indexedText);
      // Contextual prefix also lifts dense semantic alignment for the true target
      const dense = c.isGroundTruth && useContextualPrefix ? 0.89 : c.denseScore;
      return { ...c, indexedText, bm25, dense };
    });

    const byBm25 = [...docs].sort((a, b) => b.bm25 - a.bm25 || a.id.localeCompare(b.id));
    const byDense = [...docs].sort((a, b) => b.dense - a.dense || a.id.localeCompare(b.id));

    return docs
      .map((d) => {
        const bm25Rank = byBm25.findIndex((x) => x.id === d.id) + 1;
        const denseRank = byDense.findIndex((x) => x.id === d.id) + 1;
        const rrf = 1 / (rrfK + bm25Rank) + 1 / (rrfK + denseRank);
        const finalScore =
          mode === 'dense' ? d.dense : mode === 'bm25' ? d.bm25 : Number((rrf * 100).toFixed(2));
        return { ...d, bm25Rank, denseRank, finalScore };
      })
      .sort((a, b) => b.finalScore - a.finalScore);
  }, [useContextualPrefix, mode, rrfK]);

  const top1Hit = ranked[0]?.isGroundTruth ?? false;
  const isProductionBest = useContextualPrefix && mode === 'hybrid_rrf' && top1Hit;

  const handlePass = async () => {
    if (!isProductionBest) return;
    setVerified(true);
    await recordT1LabCompletion(chapterId, labId, 3);
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/80 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-semibold text-sky-300">
            <Database className="h-4 w-4" />
            混合 RAG 检索实验室（大白话直击“为什么向量搜索会漏掉活动码”）
          </span>
          <p className="mt-1 text-[11px] text-slate-400">
            买家提问：<strong className="text-amber-200">“黑五活动码 PROMO-BF26 的 VIP 满减能和生鲜直降券叠加吗？”</strong>
          </p>
        </div>
        {verified && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            检索调优已通关
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="flex cursor-pointer items-start justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div>
            <div className="font-semibold text-slate-100">1. 开启 Contextual Retrieval（入库贴身份标签）</div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              给孤零零的分块补上「来自哪份文档 + 活动码 PROMO-BF26」，防止切片丢失上下文。
            </p>
          </div>
          <input
            type="checkbox"
            checked={useContextualPrefix}
            onChange={(e) => setUseContextualPrefix(e.target.checked)}
            className="mt-1 h-4 w-4 accent-emerald-500"
          />
        </label>

        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
          <div className="font-semibold text-slate-100">2. 选择召回策略（关键词 vs 向量 vs RRF 融合）</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(
              [
                { id: 'dense', label: '仅语义向量' },
                { id: 'bm25', label: '仅 BM25 关键词' },
                { id: 'hybrid_rrf', label: 'BM25 + 向量 (RRF 融合)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                  mode === opt.id
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {mode === 'hybrid_rrf' && (
            <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-400">
              <span>RRF 平滑常数 k = {rrfK}</span>
              <input
                type="range"
                min={10}
                max={120}
                step={10}
                value={rrfK}
                onChange={(e) => setRrfK(Number(e.target.value))}
                className="flex-1 accent-sky-400"
              />
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Search className="h-3.5 w-3.5 text-sky-400" />
            实时 Top-5 召回排行榜
          </span>
          <span className={top1Hit ? 'font-semibold text-emerald-300' : 'font-semibold text-rose-300'}>
            {top1Hit ? '✓ 真实目标条款已命中第 1 名！' : '✗ 真实目标条款未排到第 1 名（存在漏召回风险）'}
          </span>
        </div>

        {ranked.map((doc, idx) => (
          <div
            key={doc.id}
            className={`rounded-lg border p-2.5 transition ${
              doc.isGroundTruth
                ? idx === 0
                  ? 'border-emerald-500/60 bg-emerald-950/25'
                  : 'border-amber-500/50 bg-amber-950/15'
                : 'border-slate-800 bg-slate-950/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 font-bold text-slate-100">
                  #{idx + 1}
                </span>
                {doc.isGroundTruth && (
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-300">
                    标准答案条款
                  </span>
                )}
              </div>
              <span className="text-slate-400">
                BM25 #{doc.bm25Rank} ({doc.bm25}) · Dense #{doc.denseRank} ({doc.dense}) · 综合分{' '}
                <strong className="text-sky-300">{doc.finalScore}</strong>
              </span>
            </div>
            {useContextualPrefix && (
              <div className="mt-1 font-mono text-[10px] text-sky-300">{doc.contextPrefix}</div>
            )}
            <p className="mt-1 text-[11px] text-slate-200">{doc.rawText}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-sky-500/30 bg-sky-950/20 p-3">
        <span className="text-[11px] text-sky-100">
          {isProductionBest
            ? '生产最佳实践达成：入库补全上下文前缀 + BM25/向量 RRF 融合，将长尾活动码精准推至 #1！'
            : '请开启 Contextual Retrieval 并切换至「BM25 + 向量 (RRF 融合)」体验生产级混合召回。'}
        </span>
        <button
          type="button"
          disabled={!isProductionBest}
          onClick={() => void handlePass()}
          className="inline-flex items-center gap-1 rounded-md bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {verified ? '已通关打卡' : '确认混合检索通关'}
        </button>
      </div>
    </div>
  );
}
