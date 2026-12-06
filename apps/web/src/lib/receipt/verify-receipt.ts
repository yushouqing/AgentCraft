import { z } from 'zod';

const receiptSchema = z.object({
  schemaVersion: z.literal(1),
  labId: z.string().min(1),
  passed: z.number().int().min(1),
  total: z.number().int().min(1),
  testNames: z.array(z.string().min(1)).min(1),
  verifiedAt: z.string().min(1),
  receiptHash: z.string().regex(/^[a-f0-9]{64}$/i, 'Invalid SHA-256 hex digest'),
});

export type VerifiedCliReceipt = z.infer<typeof receiptSchema>;

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  const nodeCrypto = await import('node:crypto');
  return nodeCrypto.createHash('sha256').update(bytes).digest('hex');
}

export async function verifyCliReceiptJson(
  rawJson: string,
  expectedLabId?: string
): Promise<{ ok: true; receipt: VerifiedCliReceipt } | { ok: false; error: string }> {
  let raw: unknown;
  try {
    raw = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'JSON 格式无效，请完整复制 agent-lab verify 输出的收据内容。' };
  }

  const parsed = receiptSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: `收据字段校验失败：${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
    };
  }

  const receipt = parsed.data;
  if (receipt.passed !== receipt.total) {
    return { ok: false, error: `测试未全部通过（${receipt.passed}/${receipt.total}），无法同步通关进度。` };
  }

  if (expectedLabId && receipt.labId !== expectedLabId) {
    return {
      ok: false,
      error: `收据 Lab ID 不匹配：当前章节需要 ${expectedLabId}，但收据为 ${receipt.labId}。`,
    };
  }

  const sortedNames = [...receipt.testNames].sort();
  const canonical = `${receipt.schemaVersion}|${receipt.labId}|${receipt.passed}|${receipt.total}|${sortedNames.join(',')}|${receipt.verifiedAt}`;
  const computed = await sha256Hex(canonical);

  if (computed.toLowerCase() !== receipt.receiptHash.toLowerCase()) {
    return { ok: false, error: '收据 SHA-256 哈希校验失败（内容可能被篡改或截断）。' };
  }

  return { ok: true, receipt };
}
