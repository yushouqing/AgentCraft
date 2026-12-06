import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TokenTemperatureSimulator } from '../src/components/xray/TokenTemperatureSimulator';
import { estimateTokens, softmaxWithTemperature } from '../src/lib/xray/token-math';

describe('token-math & TokenTemperatureSimulator', () => {
  it('tokenizes mixed Chinese, English, and code into visual token chunks', () => {
    const tokens = estimateTokens('你好 ShopPilot_v01!');
    expect(tokens.map((t) => t.text)).toEqual(['你', '好', 'ShopPilot_v01', '!']);
  });

  it('computes greedy 100% probability at temperature=0 and flattens distribution as temperature rises', () => {
    const logits = [4.0, 2.0, 1.0, 0.2];
    const greedy = softmaxWithTemperature(logits, 0);
    expect(greedy).toEqual([1, 0, 0, 0]);

    const cool = softmaxWithTemperature(logits, 0.3);
    const hot = softmaxWithTemperature(logits, 1.4);
    expect(cool[0]).toBeGreaterThan(hot[0]);
    expect(hot.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 5);
  });

  it('updates token count and temperature probabilities interactively in the UI', () => {
    render(<TokenTemperatureSimulator />);
    const input = screen.getByLabelText(/输入任意文本或代码观察分词/);
    fireEvent.change(input, { target: { value: 'Order ORD-1001 已发货' } });
    expect(screen.getByText(/Token 总数/)).toBeInTheDocument();

    const slider = screen.getByLabelText(/Temperature 采样温度/);
    fireEvent.change(slider, { target: { value: '0' } });
    expect(screen.getByText('100%')).toBeInTheDocument();
  });
});
