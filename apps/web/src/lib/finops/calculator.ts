export interface ModelTierPricing {
  id: string;
  label: string;
  flagshipName: string;
  fastName: string;
  /** USD per 1M input tokens */
  flagshipInputPer1M: number;
  /** USD per 1M cached input tokens */
  flagshipCachedPer1M: number;
  /** USD per 1M output tokens */
  flagshipOutputPer1M: number;
  fastInputPer1M: number;
  fastCachedPer1M: number;
  fastOutputPer1M: number;
  flagshipTtftMs: number;
  fastTtftMs: number;
}

export const MODEL_PRICING_PRESETS: ModelTierPricing[] = [
  {
    id: 'openai',
    label: 'GPT-4o（深思）+ GPT-4o-mini（快路由）',
    flagshipName: 'GPT-4o',
    fastName: 'GPT-4o-mini',
    flagshipInputPer1M: 2.5,
    flagshipCachedPer1M: 1.25,
    flagshipOutputPer1M: 10.0,
    fastInputPer1M: 0.15,
    fastCachedPer1M: 0.075,
    fastOutputPer1M: 0.6,
    flagshipTtftMs: 1450,
    fastTtftMs: 360,
  },
  {
    id: 'claude',
    label: 'Claude Sonnet（深思）+ Haiku（快路由）',
    flagshipName: 'Claude Sonnet',
    fastName: 'Claude Haiku',
    flagshipInputPer1M: 3.0,
    flagshipCachedPer1M: 0.3,
    flagshipOutputPer1M: 15.0,
    fastInputPer1M: 0.8,
    fastCachedPer1M: 0.08,
    fastOutputPer1M: 4.0,
    flagshipTtftMs: 1650,
    fastTtftMs: 420,
  },
  {
    id: 'deepseek',
    label: 'DeepSeek-R1（深思）+ DeepSeek-V3（快路由）',
    flagshipName: 'DeepSeek-R1',
    fastName: 'DeepSeek-V3',
    flagshipInputPer1M: 0.55,
    flagshipCachedPer1M: 0.14,
    flagshipOutputPer1M: 2.19,
    fastInputPer1M: 0.27,
    fastCachedPer1M: 0.07,
    fastOutputPer1M: 1.1,
    flagshipTtftMs: 2100,
    fastTtftMs: 520,
  },
  {
    id: 'gemini',
    label: 'Gemini 2.5 Pro（深思）+ Gemini 2.5 Flash（快路由）',
    flagshipName: 'Gemini 2.5 Pro',
    fastName: 'Gemini 2.5 Flash',
    flagshipInputPer1M: 1.25,
    flagshipCachedPer1M: 0.31,
    flagshipOutputPer1M: 10.0,
    fastInputPer1M: 0.15,
    fastCachedPer1M: 0.0375,
    fastOutputPer1M: 0.6,
    flagshipTtftMs: 1500,
    fastTtftMs: 340,
  },
];

export interface FinOpsInputs {
  presetId: string;
  dailySessions: number;
  avgTurnsPerSession: number;
  staticPrefixTokens: number;
  dynamicPerTurnTokens: number;
  avgOutputTokens: number;
  cacheHitPct: number; // 0..95
  fastRoutePct: number; // 0..90
  compactionSavingsPct: number; // 0..55
}

export interface FinOpsResult {
  preset: ModelTierPricing;
  naiveMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  naiveMonthlyCny: number;
  optimizedMonthlyCny: number;
  naiveAvgTtftMs: number;
  optimizedAvgTtftMs: number;
  costPerSessionNaiveUsd: number;
  costPerSessionOptimizedUsd: number;
}

export const USD_TO_CNY = 7.25;

export function calculateFinOps(inputs: FinOpsInputs): FinOpsResult {
  const preset =
    MODEL_PRICING_PRESETS.find((p) => p.id === inputs.presetId) ?? MODEL_PRICING_PRESETS[0];

  const monthlyCalls = inputs.dailySessions * inputs.avgTurnsPerSession * 30;
  const avgHistoryGrowth = (inputs.avgTurnsPerSession * inputs.dynamicPerTurnTokens) / 2;
  const naiveInputPerCall = inputs.staticPrefixTokens + avgHistoryGrowth;
  const naiveOutputPerCall = inputs.avgOutputTokens;

  const naiveMonthlyUsd =
    (monthlyCalls * naiveInputPerCall * preset.flagshipInputPer1M) / 1_000_000 +
    (monthlyCalls * naiveOutputPerCall * preset.flagshipOutputPer1M) / 1_000_000;

  const cacheRatio = Math.min(0.95, Math.max(0, inputs.cacheHitPct / 100));
  const fastRatio = Math.min(0.9, Math.max(0, inputs.fastRoutePct / 100));
  const compactRatio = Math.min(0.55, Math.max(0, inputs.compactionSavingsPct / 100));

  const optimizedDynamic = avgHistoryGrowth * (1 - compactRatio);
  const cachedPrefixPerCall = inputs.staticPrefixTokens * cacheRatio;
  const uncachedInputPerCall = inputs.staticPrefixTokens * (1 - cacheRatio) + optimizedDynamic;

  const computeTierCost = (inPrice: number, cachedPrice: number, outPrice: number) =>
    (uncachedInputPerCall * inPrice +
      cachedPrefixPerCall * cachedPrice +
      naiveOutputPerCall * outPrice) /
    1_000_000;

  const flagshipPerCall = computeTierCost(
    preset.flagshipInputPer1M,
    preset.flagshipCachedPer1M,
    preset.flagshipOutputPer1M
  );
  const fastPerCall = computeTierCost(
    preset.fastInputPer1M,
    preset.fastCachedPer1M,
    preset.fastOutputPer1M
  );

  const optimizedMonthlyUsd =
    monthlyCalls * ((1 - fastRatio) * flagshipPerCall + fastRatio * fastPerCall);
  const monthlySavingsUsd = Math.max(0, naiveMonthlyUsd - optimizedMonthlyUsd);
  const savingsPct = naiveMonthlyUsd > 0 ? (monthlySavingsUsd / naiveMonthlyUsd) * 100 : 0;

  const prefixFactor = 1 + inputs.staticPrefixTokens / 25_000;
  const naiveAvgTtftMs = Math.round(preset.flagshipTtftMs * prefixFactor);
  const optimizedPrefixFactor = 1 + (inputs.staticPrefixTokens * (1 - cacheRatio * 0.75)) / 25_000;
  const optimizedAvgTtftMs = Math.round(
    ((1 - fastRatio) * preset.flagshipTtftMs + fastRatio * preset.fastTtftMs) * optimizedPrefixFactor
  );

  const monthlySessions = Math.max(1, inputs.dailySessions * 30);

  return {
    preset,
    naiveMonthlyUsd,
    optimizedMonthlyUsd,
    monthlySavingsUsd,
    annualSavingsUsd: monthlySavingsUsd * 12,
    savingsPct,
    naiveMonthlyCny: naiveMonthlyUsd * USD_TO_CNY,
    optimizedMonthlyCny: optimizedMonthlyUsd * USD_TO_CNY,
    naiveAvgTtftMs,
    optimizedAvgTtftMs,
    costPerSessionNaiveUsd: naiveMonthlyUsd / monthlySessions,
    costPerSessionOptimizedUsd: optimizedMonthlyUsd / monthlySessions,
  };
}

export function buildFinOpsMarkdownReport(inputs: FinOpsInputs, res: FinOpsResult): string {
  return [
    `## AI Agent FinOps 成本与延迟测算报告（${res.preset.label}）`,
    '',
    `- 业务规模：日均 **${inputs.dailySessions.toLocaleString('en-US')}** 会话 × 平均 **${inputs.avgTurnsPerSession}** 轮（月调用 ${(inputs.dailySessions * inputs.avgTurnsPerSession * 30).toLocaleString('en-US')} 次）`,
    `- 工程优化组合：前缀缓存命中 **${inputs.cacheHitPct}%** + 快慢模型分层路由（快模型占比 **${inputs.fastRoutePct}%**）+ 上下文压缩裁剪 **${inputs.compactionSavingsPct}%**`,
    '',
    '| 指标维度 | 裸奔基线（全旗舰无缓存） | AgentCraft 工程优化方案 | 收益对比 |',
    '| --- | ---: | ---: | ---: |',
    `| 月度推理账单 (USD) | $${res.naiveMonthlyUsd.toFixed(0)} | **$${res.optimizedMonthlyUsd.toFixed(0)}** | **省 ${res.savingsPct.toFixed(1)}% (-$${res.monthlySavingsUsd.toFixed(0)}/月)** |`,
    `| 月度推理账单 (CNY) | ¥${Math.round(res.naiveMonthlyCny).toLocaleString('en-US')} | **¥${Math.round(res.optimizedMonthlyCny).toLocaleString('en-US')}** | **年省 ¥${Math.round(res.annualSavingsUsd * USD_TO_CNY).toLocaleString('en-US')}** |`,
    `| 单会话平均成本 | $${res.costPerSessionNaiveUsd.toFixed(4)} | **$${res.costPerSessionOptimizedUsd.toFixed(4)}** | 成本大幅收敛 |`,
    `| 平均首字延迟 (TTFT) | ${res.naiveAvgTtftMs} ms | **${res.optimizedAvgTtftMs} ms** | **提速 ${Math.max(0, Math.round(((res.naiveAvgTtftMs - res.optimizedAvgTtftMs) / Math.max(1, res.naiveAvgTtftMs)) * 100))}%** |`,
  ].join('\n');
}
