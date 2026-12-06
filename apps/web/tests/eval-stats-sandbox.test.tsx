import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EvalStatsSandbox } from '../src/components/xray/EvalStatsSandbox';
import {
  BUDGET_CAPABILITY_SERIES,
  computeMultipleComparisonsFwer,
  computePairedMcNemar,
  computePassMetrics,
} from '../src/lib/xray/eval-stats';

describe('eval-stats mathematical correctness', () => {
  it('computes Pass@k and Pass^k accurately and clamps inputs', () => {
    const res = computePassMetrics(0.8, 5);
    expect(res.passAtK).toBeCloseTo(1 - Math.pow(0.2, 5), 6); // 0.99968
    expect(res.passPowK).toBeCloseTo(Math.pow(0.8, 5), 6); // 0.32768
    expect(computePassMetrics(1.5, 0)).toEqual({ passAtK: 1, passPowK: 1, k: 1, singlePassRate: 1 });
    expect(computePassMetrics(-0.5, 3)).toEqual({ passAtK: 0, passPowK: 0, k: 3, singlePassRate: 0 });
  });

  it('computes exact two-sided McNemar binomial p-value for small and large discordant counts', () => {
    // No discordant pairs -> p = 1.0, not significant
    const zero = computePairedMcNemar(0, 0);
    expect(zero.pValue).toBe(1);
    expect(zero.significantAt05).toBe(false);

    // Classic noisy prompt tweak: b=8, c=4 -> 2 * sum_{i=0..4} C(12,i) / 2^12 = 2 * 794 / 4096 = 0.387695...
    const noisy = computePairedMcNemar(8, 4);
    expect(noisy.pValue).toBeCloseTo(0.387695, 4);
    expect(noisy.significantAt05).toBe(false);

    // Genuine improvement: b=14, c=2 -> 2 * (1 + 16 + 120) / 65536 = 0.0041809...
    const sig = computePairedMcNemar(14, 2);
    expect(sig.pValue).toBeCloseTo(0.00418, 4);
    expect(sig.significantAt05).toBe(true);

    // Large discordant counts without float overflow
    const large = computePairedMcNemar(600, 500);
    expect(Number.isFinite(large.pValue)).toBe(true);
    expect(large.pValue).toBeGreaterThan(0);
    expect(large.pValue).toBeLessThan(0.01);
    expect(large.significantAt05).toBe(true);
  });

  it('computes FWER 6-comparison false-positive trap (~26.5%) and Bonferroni alpha', () => {
    const fwer6 = computeMultipleComparisonsFwer(6, 0.05);
    expect(fwer6.familyWiseErrorRate).toBeCloseTo(1 - Math.pow(0.95, 6), 6); // 0.264908
    expect(fwer6.bonferroniAlpha).toBeCloseTo(0.05 / 6, 6);
  });

  it('demonstrates budget-capability curve inversion across step budgets', () => {
    expect(BUDGET_CAPABILITY_SERIES.length).toBeGreaterThanOrEqual(4);
    const shortBudget = BUDGET_CAPABILITY_SERIES[0];
    const longBudget = BUDGET_CAPABILITY_SERIES[BUDGET_CAPABILITY_SERIES.length - 1];
    expect(shortBudget.fastModelPassRate).toBeGreaterThan(shortBudget.reasoningModelPassRate);
    expect(longBudget.reasoningModelPassRate).toBeGreaterThan(longBudget.fastModelPassRate);
  });
});

describe('EvalStatsSandbox UI', () => {
  it('renders Pass@k vs Pass^k, McNemar calculator, and multiple-comparisons trap interactively', () => {
    render(<EvalStatsSandbox />);
    expect(screen.getByText(/评估统计学交互实验台/)).toBeInTheDocument();
    expect(screen.getByText(/Pass@k = 1 - \(1 - p\)\^k/)).toBeInTheDocument();
    expect(screen.getByText(/Pass\^k = p\^k/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /McNemar & 假阳性/ }));
    expect(screen.getByText(/配对 McNemar 检验/)).toBeInTheDocument();
    expect(screen.getAllByText(/26\.5%/).length).toBeGreaterThanOrEqual(1);

    // Regression case (b=2 < c=14) must render rose warning banner, NOT emerald green
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[0], { target: { value: '2' } });
    fireEvent.change(sliders[1], { target: { value: '14' } });
    const verdictBanner = screen.getByText(/统计显著退化/).closest('div')?.parentElement;
    expect(verdictBanner?.className).toContain('rose');
    expect(verdictBanner?.className).not.toContain('emerald');

    fireEvent.click(screen.getByRole('tab', { name: /预算—能力曲线/ }));
    expect(screen.getByText(/预算—能力曲线反转/)).toBeInTheDocument();
  });
});
