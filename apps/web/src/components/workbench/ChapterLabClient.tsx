'use client';

import { LabPanel } from '@/components/workbench/LabPanel';
import { getAgentCraftDb } from '@/store/db';

export function ChapterLabClient({
  chapterId,
  labId,
  starterCode,
}: {
  chapterId: string;
  labId: string;
  starterCode: string;
}) {
  const handlePass = async (summary: { passed: number; total: number; mode: string }) => {
    const db = getAgentCraftDb();
    const now = new Date().toISOString();
    await db.labSubmissions.put({
      labId,
      codeFiles: { 'main.py': starterCode },
      passedAssertions: summary.passed,
      totalAssertions: summary.total,
      verifiedVia:
        summary.mode === 'live'
          ? 'pyodide_live'
          : summary.mode === 'replay'
            ? 'replay'
            : 'pyodide_sim',
      updatedAt: now,
    });
    await db.chapterProgress.put({
      chapterId,
      status: 'completed',
      lastVisitedAt: now,
    });
  };

  return <LabPanel labId={labId} starterCode={starterCode} onPass={(s) => void handlePass(s)} />;
}
