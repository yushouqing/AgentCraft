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
      await db.labSubmissions.put({
        labId,
        codeFiles: {},
        passedAssertions: goalsCompleted,
        totalAssertions: goalsCompleted,
        verifiedVia: 't1_interactive',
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
