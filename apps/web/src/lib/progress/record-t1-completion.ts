import { notifyProgressUpdated } from '@/components/workbench/InteractiveSidebar';
import { getAgentCraftDb } from '@/store/db';

export async function recordT1LabCompletion(
  chapterId: string,
  labId: string,
  goalsCompleted: number
): Promise<void> {
  try {
    const db = getAgentCraftDb();
    const now = new Date().toISOString();
    await db.transaction('rw', db.labSubmissions, db.chapterProgress, async () => {
      const existing = await db.labSubmissions.get(labId);
      const preservedVerifiedVia =
        existing?.verifiedVia === 'cli_receipt' ? 'cli_receipt' : 't1_interactive';
      await db.labSubmissions.put({
        labId,
        codeFiles: existing?.codeFiles ?? {},
        passedAssertions: Math.max(existing?.passedAssertions ?? 0, goalsCompleted),
        totalAssertions: Math.max(existing?.totalAssertions ?? 0, goalsCompleted),
        verifiedVia: preservedVerifiedVia,
        solvedMode: existing?.solvedMode,
        receiptHash: existing?.receiptHash,
        updatedAt: now,
      });
      await db.chapterProgress.put({
        chapterId,
        status: 'completed',
        lastVisitedAt: now,
      });
    });
    notifyProgressUpdated();
  } catch {
    // Graceful degradation when IndexedDB is unavailable
  }
}
