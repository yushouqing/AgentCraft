import { z } from 'zod';
import type { AgentCraftDB } from './db';

const BACKUP_SCHEMA_VERSION = 1;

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

const backupEnvelopeSchema = z.object({
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  exportedAt: z.string().min(1),
  data: z.object({
    chapterProgress: z.array(chapterProgressSchema),
    labSubmissions: z.array(labSubmissionSchema),
    quizAttempts: z.array(quizAttemptSchema),
    notesAndBookmarks: z.array(noteBookmarkSchema),
  }),
});

export async function exportLearnerBackup(db: AgentCraftDB): Promise<string> {
  const [chapterProgress, labSubmissions, quizAttempts, notesAndBookmarks] = await Promise.all([
    db.chapterProgress.toArray(),
    db.labSubmissions.toArray(),
    db.quizAttempts.toArray(),
    db.notesAndBookmarks.toArray(),
  ]);

  return JSON.stringify(
    {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: { chapterProgress, labSubmissions, quizAttempts, notesAndBookmarks },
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

  const { chapterProgress, labSubmissions, quizAttempts, notesAndBookmarks } = parsed.data.data;

  await db.transaction(
    'rw',
    db.chapterProgress,
    db.labSubmissions,
    db.quizAttempts,
    db.notesAndBookmarks,
    async () => {
      await db.chapterProgress.clear();
      await db.labSubmissions.clear();
      await db.quizAttempts.clear();
      await db.notesAndBookmarks.clear();

      if (chapterProgress.length > 0) await db.chapterProgress.bulkPut(chapterProgress);
      if (labSubmissions.length > 0) await db.labSubmissions.bulkPut(labSubmissions);
      if (quizAttempts.length > 0) await db.quizAttempts.bulkPut(quizAttempts);
      if (notesAndBookmarks.length > 0) await db.notesAndBookmarks.bulkPut(notesAndBookmarks);
    }
  );

  return {
    ok: true,
    importedCounts: {
      chapterProgress: chapterProgress.length,
      labSubmissions: labSubmissions.length,
      quizAttempts: quizAttempts.length,
      notesAndBookmarks: notesAndBookmarks.length,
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
