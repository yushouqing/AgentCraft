export interface PassMetricsResult {
  singlePassRate: number;
  k: number;
  passAtK: number;
  passPowK: number;
}

export interface McNemarResult {
  bOnlyNewPassed: number;
  cOnlyOldPassed: number;
  discordantTotal: number;
  chiSquareCorrected: number;
  pValue: number;
  significantAt05: boolean;
  verdict: string;
}

export interface MultipleComparisonsResult {
  comparisons: number;
  alpha: number;
  familyWiseErrorRate: number;
  bonferroniAlpha: number;
}

export interface BudgetCapabilityPoint {
  stepBudget: number;
  label: string;
  fastModelPassRate: number;
  reasoningModelPassRate: number;
}

export const BUDGET_CAPABILITY_SERIES: BudgetCapabilityPoint[] = [
  { stepBudget: 2, label: '2 步 (短预算)', fastModelPassRate: 0.72, reasoningModelPassRate: 0.54 },
  { stepBudget: 5, label: '5 步 (中预算)', fastModelPassRate: 0.78, reasoningModelPassRate: 0.76 },
  { stepBudget: 10, label: '10 步 (长程)', fastModelPassRate: 0.80, reasoningModelPassRate: 0.89 },
  { stepBudget: 20, label: '20 步 (深度排查)', fastModelPassRate: 0.81, reasoningModelPassRate: 0.95 },
];

export function computePassMetrics(singleTrialPassRate: number, k: number): PassMetricsResult {
  const p = Number.isFinite(singleTrialPassRate)
    ? Math.min(1, Math.max(0, singleTrialPassRate))
    : 0;
  const trials = Number.isFinite(k) ? Math.max(1, Math.floor(k)) : 1;
  const passAtK = 1 - Math.pow(1 - p, trials);
  const passPowK = Math.pow(p, trials);
  return {
    singlePassRate: p,
    k: trials,
    passAtK,
    passPowK,
  };
}

// Lanczos approximation for ln(Gamma(z)) — O(1) memory, accurate to ~15 digits for z > 0
const LANCZOS_COEFFS = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

function logGamma(z: number): number {
  const x = z - 1;
  let sum = LANCZOS_COEFFS[0];
  for (let i = 1; i < LANCZOS_COEFFS.length; i += 1) {
    sum += LANCZOS_COEFFS[i] / (x + i);
  }
  const t = x + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(sum);
}

function exactTwoSidedBinomialP(n: number, kMin: number): number {
  if (n <= 0) return 1;
  if (kMin * 2 >= n) return 1;

  const logNFact = logGamma(n + 1);
  const nLog2 = n * Math.LN2;
  let tailSum = 0;
  for (let i = 0; i <= kMin; i += 1) {
    const logProb = logNFact - logGamma(i + 1) - logGamma(n - i + 1) - nLog2;
    tailSum += Math.exp(logProb);
  }
  return Math.min(1, 2 * tailSum);
}

export function computePairedMcNemar(bOnlyNewPassed: number, cOnlyOldPassed: number): McNemarResult {
  const b = Number.isFinite(bOnlyNewPassed) ? Math.max(0, Math.floor(bOnlyNewPassed)) : 0;
  const c = Number.isFinite(cOnlyOldPassed) ? Math.max(0, Math.floor(cOnlyOldPassed)) : 0;
  const n = b + c;

  if (n === 0) {
    return {
      bOnlyNewPassed: 0,
      cOnlyOldPassed: 0,
      discordantTotal: 0,
      chiSquareCorrected: 0,
      pValue: 1,
      significantAt05: false,
      verdict: '无分歧样本（b=0, c=0），无法证明新旧方案存在差异。',
    };
  }

  const diff = Math.abs(b - c);
  const chiSquareCorrected = diff > 1 ? Math.pow(diff - 1, 2) / n : 0;
  const pValue = exactTwoSidedBinomialP(n, Math.min(b, c));
  const significantAt05 = pValue < 0.05;

  let verdict: string;
  if (!significantAt05) {
    verdict = `统计不显著（p = ${pValue.toFixed(4)} ≥ 0.05）：当前差异落入随机噪声区间，切勿误判为“真实提升”。`;
  } else if (b > c) {
    verdict = `统计显著提升（p = ${pValue.toFixed(4)} < 0.05）：新方案显著优于基线（b=${b} > c=${c}）。`;
  } else {
    verdict = `统计显著退化（p = ${pValue.toFixed(4)} < 0.05）：新方案显著差于基线（b=${b} < c=${c}），应立即回滚。`;
  }

  return {
    bOnlyNewPassed: b,
    cOnlyOldPassed: c,
    discordantTotal: n,
    chiSquareCorrected,
    pValue,
    significantAt05,
    verdict,
  };
}

export function computeMultipleComparisonsFwer(
  numComparisons: number,
  alpha = 0.05
): MultipleComparisonsResult {
  const m = Number.isFinite(numComparisons) ? Math.max(1, Math.floor(numComparisons)) : 1;
  const a = Number.isFinite(alpha) ? Math.min(0.99, Math.max(0.0001, alpha)) : 0.05;
  const familyWiseErrorRate = 1 - Math.pow(1 - a, m);
  return {
    comparisons: m,
    alpha: a,
    familyWiseErrorRate,
    bonferroniAlpha: a / m,
  };
}
