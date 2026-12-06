'use client';

import type { VerifiedCliReceipt } from '@/lib/receipt/verify-receipt';
import { getAgentCraftDb } from '@/store/db';
import { ReceiptImporterCard } from './ReceiptImporterCard';

export function ChapterT3LabClient({
  chapterId,
  labId,
  cliCommand,
  runtimeBadges,
}: {
  chapterId: string;
  labId: string;
  cliCommand: string;
  runtimeBadges: string[];
}) {
  const handleVerified = async (receipt: VerifiedCliReceipt) => {
    const db = getAgentCraftDb();
    const now = new Date().toISOString();
    await db.transaction('rw', db.labSubmissions, db.chapterProgress, async () => {
      await db.labSubmissions.put({
        labId: receipt.labId,
        codeFiles: {},
        passedAssertions: receipt.passed,
        totalAssertions: receipt.total,
        verifiedVia: 'cli_receipt',
        receiptHash: receipt.receiptHash,
        updatedAt: now,
      });
      await db.chapterProgress.put({
        chapterId,
        status: 'completed',
        lastVisitedAt: now,
      });
    });
  };

  return (
    <ReceiptImporterCard
      expectedLabId={labId}
      cliCommand={cliCommand}
      runtimeBadges={runtimeBadges}
      onVerified={handleVerified}
    />
  );
}
