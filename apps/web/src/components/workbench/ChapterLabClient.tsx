'use client';

import { useEffect, useRef, useState } from 'react';
import { LabPanel } from '@/components/workbench/LabPanel';
import { getAgentCraftDb } from '@/store/db';
import { notifyProgressUpdated } from './InteractiveSidebar';

export function ChapterLabClient({
  chapterId,
  labId,
  starterCode,
  challengeCode,
  challengeHints = [],
  enableReplay = true,
}: {
  chapterId: string;
  labId: string;
  starterCode: string;
  challengeCode?: string;
  challengeHints?: string[];
  enableReplay?: boolean;
}) {
  const [draftCode, setDraftCode] = useState<string | undefined>(undefined);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    const loadDraft = async () => {
      try {
        const existing = await getAgentCraftDb().labSubmissions.get(labId);
        if (active && existing?.codeFiles?.['main.py']) {
          setDraftCode(existing.codeFiles['main.py']);
        } else if (active) {
          setDraftCode(undefined);
        }
      } catch {
        // ignore if IndexedDB unavailable
      }
    };
    void loadDraft();
    return () => {
      active = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [labId]);

  const handleDraftChange = (nextCode: string) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void (async () => {
        try {
          const db = getAgentCraftDb();
          await db.transaction('rw', db.labSubmissions, async () => {
            const existing = await db.labSubmissions.get(labId);
            await db.labSubmissions.put({
              labId,
              codeFiles: { ...(existing?.codeFiles ?? {}), 'main.py': nextCode },
              passedAssertions: existing?.passedAssertions ?? 0,
              totalAssertions: existing?.totalAssertions ?? 0,
              verifiedVia: existing?.verifiedVia ?? 'pyodide_sim',
              solvedMode: existing?.solvedMode,
              receiptHash: existing?.receiptHash,
              updatedAt: new Date().toISOString(),
            });
          });
        } catch {
          // ignore storage quota errors on background draft save
        }
      })();
    }, 600);
  };

  const handlePass = async (summary: {
    passed: number;
    total: number;
    mode: 'simulator' | 'live';
    solvedMode: 'challenge' | 'solution_assisted';
    code: string;
  }) => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    try {
      const db = getAgentCraftDb();
      const now = new Date().toISOString();
      await db.transaction('rw', db.labSubmissions, db.chapterProgress, async () => {
        const existing = await db.labSubmissions.get(labId);
        const preservedSolvedMode =
          existing?.solvedMode === 'challenge' ? 'challenge' : summary.solvedMode;
        const preservedVerifiedVia =
          existing?.verifiedVia === 'cli_receipt'
            ? 'cli_receipt'
            : summary.mode === 'live'
              ? 'pyodide_live'
              : 'pyodide_sim';
        await db.labSubmissions.put({
          labId,
          codeFiles: { ...(existing?.codeFiles ?? {}), 'main.py': summary.code },
          passedAssertions: Math.max(existing?.passedAssertions ?? 0, summary.passed),
          totalAssertions: Math.max(existing?.totalAssertions ?? 0, summary.total),
          verifiedVia: preservedVerifiedVia,
          solvedMode: preservedSolvedMode,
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
      // stay graceful if IndexedDB is blocked or quota-exceeded
    }
  };

  return (
    <LabPanel
      labId={labId}
      starterCode={starterCode}
      challengeCode={challengeCode}
      challengeHints={challengeHints}
      enableReplay={enableReplay}
      initialDraftCode={draftCode}
      onDraftChange={handleDraftChange}
      onPass={(s) => void handlePass(s)}
    />
  );
}
