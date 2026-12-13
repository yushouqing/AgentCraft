import { z } from 'zod';
import type { AgentCraftDB } from './db';

const BACKUP_SCHEMA_VERSION = 2;

const chapterProgressSchema = z.object({
  chapterId: z.string().min(1),
  status: z.enum(['not_started', 'reading', 'completed']),
  lastVisitedAt: z.string().min(1),
});

const labSubmissionSchema = z.object({
  labId: z.string().min(1),
  codeFiles: z.record(z.string(), z.string()),
  passedAssertions: z.number().int().min(0),
  totalAssertions: z.number().int().min(0),
  verifiedVia: z.enum(['replay', 'pyodide_sim', 'pyodide_live', 'cli_receipt', 't1_interactive']),
  solvedMode: z.enum(['challenge', 'solution_assisted']).optional(),
  receiptHash: z.string().optional(),
  updatedAt: z.string().min(1),
});

const quizAttemptSchema = z.object({
  quizId: z.string().min(1),
  score: z.number().min(0).max(100),
  answers: z.array(z.number().int().min(0)),
  completedAt: z.string().min(1),
});

const noteBookmarkSchema = z.object({
  id: z.string().min(1),
  targetId: z.string().min(1),
  title: z.string().min(1),
  markdown: z.string(),
  updatedAt: z.string().min(1),
});

const learnerProfileSchema = z.object({
  id: z.string().min(1),
  track: z.enum(['beginner', 'backend_csharp', 'agent_pro']),
  recommendedChapterId: z.string().min(1),
  diagnosticScore: z.number().min(0).max(100),
  weakStages: z.array(z.number().int().min(0).max(6)),
  answers: z.array(z.number().int().min(0)),
  updatedAt: z.string().min(1),
});

const reviewCardSchema = z.object({
  cardId: z.string().min(1),
  sourceKind: z.enum(['quiz', 'glossary', 'incident']),
  stage: z.number().int().min(0).max(6),
  prompt: z.string().min(1),
  answer: z.string().min(1),
  explanation: z.string(),
  chapterHref: z.string().min(1),
  easeFactor: z.number().min(1.3).max(4),
  intervalDays: z.number().int().min(0),
  repetitions: z.number().int().min(0),
  nextReviewAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const drillAttemptSchema = z.object({
  drillId: z.string().min(1),
  kind: z.enum(['incident', 'adr']),
  stage: z.number().int().min(0).max(6),
  passed: z.boolean(),
  selectedOption: z.string().min(1),
  score: z.number().min(0).max(100),
  completedAt: z.string().min(1),
});

const backupEnvelopeSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(BACKUP_SCHEMA_VERSION)]),
  exportedAt: z.string().min(1),
  data: z.object({
    chapterProgress: z.array(chapterProgressSchema),
    labSubmissions: z.array(labSubmissionSchema),
    quizAttempts: z.array(quizAttemptSchema),
    notesAndBookmarks: z.array(noteBookmarkSchema),
    learnerProfile: z.array(learnerProfileSchema).optional().default([]),
    reviewCards: z.array(reviewCardSchema).optional().default([]),
    drillAttempts: z.array(drillAttemptSchema).optional().default([]),
  }),
});

export async function exportLearnerBackup(db: AgentCraftDB): Promise<string> {
  const [
    chapterProgress,
    labSubmissions,
    quizAttempts,
    notesAndBookmarks,
    learnerProfile,
    reviewCards,
    drillAttempts,
  ] = await Promise.all([
    db.chapterProgress.toArray(),
    db.labSubmissions.toArray(),
    db.quizAttempts.toArray(),
    db.notesAndBookmarks.toArray(),
    db.learnerProfile.toArray(),
    db.reviewCards.toArray(),
    db.drillAttempts.toArray(),
  ]);

  return JSON.stringify(
    {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: {
        chapterProgress,
        labSubmissions,
        quizAttempts,
        notesAndBookmarks,
        learnerProfile,
        reviewCards,
        drillAttempts,
      },
    },
    null,
    2
  );
}

export async function importLearnerBackup(
  db: AgentCraftDB,
  rawJson: string
): Promise<{ ok: true; importedCounts: Record<string, number> } | { ok: false; error: string }> {
  let rawParsed: unknown;
  try {
    rawParsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax.' };
  }

  const parsed = backupEnvelopeSchema.safeParse(rawParsed);
  if (!parsed.success) {
    return {
      ok: false,
      error: `Backup validation failed: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`,
    };
  }

  const {
    chapterProgress,
    labSubmissions,
    quizAttempts,
    notesAndBookmarks,
    learnerProfile,
    reviewCards,
    drillAttempts,
  } = parsed.data.data;

  await db.transaction(
    'rw',
    [
      db.chapterProgress,
      db.labSubmissions,
      db.quizAttempts,
      db.notesAndBookmarks,
      db.learnerProfile,
      db.reviewCards,
      db.drillAttempts,
    ],
    async () => {
      await db.chapterProgress.clear();
      await db.labSubmissions.clear();
      await db.quizAttempts.clear();
      await db.notesAndBookmarks.clear();
      await db.learnerProfile.clear();
      await db.reviewCards.clear();
      await db.drillAttempts.clear();

      if (chapterProgress.length > 0) await db.chapterProgress.bulkPut(chapterProgress);
      if (labSubmissions.length > 0) await db.labSubmissions.bulkPut(labSubmissions);
      if (quizAttempts.length > 0) await db.quizAttempts.bulkPut(quizAttempts);
      if (notesAndBookmarks.length > 0) await db.notesAndBookmarks.bulkPut(notesAndBookmarks);
      if (learnerProfile.length > 0) await db.learnerProfile.bulkPut(learnerProfile);
      if (reviewCards.length > 0) await db.reviewCards.bulkPut(reviewCards);
      if (drillAttempts.length > 0) await db.drillAttempts.bulkPut(drillAttempts);
    }
  );

  return {
    ok: true,
    importedCounts: {
      chapterProgress: chapterProgress.length,
      labSubmissions: labSubmissions.length,
      quizAttempts: quizAttempts.length,
      notesAndBookmarks: notesAndBookmarks.length,
      learnerProfile: learnerProfile.length,
      reviewCards: reviewCards.length,
      drillAttempts: drillAttempts.length,
    },
  };
}

export async function exportNotesAsMarkdown(db: AgentCraftDB): Promise<string> {
  const notes = await db.notesAndBookmarks.orderBy('updatedAt').reverse().toArray();
  const lines: string[] = [
    '# AgentCraft 个人学习笔记手册',
    '',
    `> 导出时间：${new Date().toISOString()}`,
    '',
  ];

  if (notes.length === 0) {
    lines.push('_当前暂无笔记，可在学习工作台中随时记录。_');
    return lines.join('\n');
  }

  for (const note of notes) {
    lines.push(`## ${note.title}`, '', `- 关联章节/条目：\`${note.targetId}\``, `- 更新时间：${note.updatedAt}`, '', note.markdown, '', '---', '');
  }

  return lines.join('\n');
}
