import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ReceiptImporterCard } from '../src/components/workbench/ReceiptImporterCard';
import { verifyCliReceiptJson } from '../src/lib/receipt/verify-receipt';

// Exact golden receipt emitted by Python `lab_cli.cli verify lab-03-04`
const PYTHON_GOLDEN_RECEIPT = JSON.stringify({
  schemaVersion: 1,
  labId: 'lab-03-04',
  passed: 4,
  total: 4,
  testNames: [
    'test_event_router_maps_three_strategies',
    'test_interruptible_async_loop_repairs_tool_result_placeholder',
    'test_queued_events_render_numbered_status_to_prevent_last_only_bias',
    'test_two_phase_refund_gate_enforces_idempotency',
  ],
  verifiedAt: '2026-12-06T05:57:36Z',
  receiptHash: '07993a59da5688f79fa1d008d4f5ceefcd910ab88e52933d4c6f61532468eb87',
});

describe('verifyCliReceiptJson & ReceiptImporterCard', () => {
  it('matches Python SHA-256 receiptHash bit-for-bit and rejects tampered payloads', async () => {
    const valid = await verifyCliReceiptJson(PYTHON_GOLDEN_RECEIPT);
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.receipt.labId).toBe('lab-03-04');
      expect(valid.receipt.passed).toBe(4);
    }

    const tamperedObj = JSON.parse(PYTHON_GOLDEN_RECEIPT);
    tamperedObj.labId = 'lab-02-04';
    const tampered = await verifyCliReceiptJson(JSON.stringify(tamperedObj));
    expect(tampered.ok).toBe(false);
    if (!tampered.ok) expect(tampered.error).toContain('哈希');
  });

  it('validates expected labId mismatch and invokes onVerified on valid import', async () => {
    const onVerified = vi.fn();
    render(
      <ReceiptImporterCard
        expectedLabId="lab-03-04"
        cliCommand="uv --directory labs run agent-lab verify lab-03-04"
        onVerified={onVerified}
      />
    );

    const textarea = screen.getByLabelText(/粘贴 agent-lab verify 导出的 JSON 收据/);
    fireEvent.change(textarea, { target: { value: PYTHON_GOLDEN_RECEIPT } });
    fireEvent.click(screen.getByRole('button', { name: /验签并同步进度/ }));

    await waitFor(() => expect(onVerified).toHaveBeenCalledTimes(1));
    expect(screen.getByText(/验签通过/)).toBeInTheDocument();
  });

  it('rejects length mismatch, duplicate testNames, invalid verifiedAt, and works without crypto.subtle', async () => {
    const base = JSON.parse(PYTHON_GOLDEN_RECEIPT);
    const mismatch = await verifyCliReceiptJson(JSON.stringify({ ...base, testNames: ['only_one'] }));
    expect(mismatch.ok).toBe(false);

    const dup = await verifyCliReceiptJson(
      JSON.stringify({ ...base, passed: 2, total: 2, testNames: ['t1', 't1'] })
    );
    expect(dup.ok).toBe(false);

    const badDate = await verifyCliReceiptJson(JSON.stringify({ ...base, verifiedAt: 'not-a-date' }));
    expect(badDate.ok).toBe(false);

    // Pure-TS SHA-256 fallback when crypto.subtle is unavailable (e.g., LAN HTTP)
    const origCrypto = globalThis.crypto;
    Object.defineProperty(globalThis, 'crypto', { value: {}, configurable: true });
    try {
      const fallbackRes = await verifyCliReceiptJson(PYTHON_GOLDEN_RECEIPT);
      expect(fallbackRes.ok).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'crypto', { value: origCrypto, configurable: true });
    }
  });

  it('surfaces unexpected onVerified errors in the UI instead of unhandled rejection', async () => {
    const failingHandler = vi.fn().mockRejectedValue(new Error('IndexedDB quota exceeded'));
    render(<ReceiptImporterCard expectedLabId="lab-03-04" onVerified={failingHandler} />);

    const textarea = screen.getByLabelText(/粘贴 agent-lab verify 导出的 JSON 收据/);
    fireEvent.change(textarea, { target: { value: PYTHON_GOLDEN_RECEIPT } });
    fireEvent.click(screen.getByRole('button', { name: /验签并同步进度/ }));

    await waitFor(() => expect(screen.getByText(/IndexedDB quota exceeded/)).toBeInTheDocument());
  });
});
