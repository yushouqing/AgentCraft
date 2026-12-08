import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { AgentCraftDB, computeSkillRadar } from '../src/store/db';
import {
  exportLearnerBackup,
  exportNotesAsMarkdown,
  importLearnerBackup,
} from '../src/store/export-import';
import { createByokKeyStore } from '../src/store/key-store';

describe('Learner persistence, skill radar & atomic backup import', () => {
  let db: AgentCraftDB;

  beforeEach(async () => {
    db = new AgentCraftDB(`test-${Math.random().toString(36).slice(2)}`);
    await db.chapterProgress.put({
      chapterId: 'ch-00-01',
      status: 'completed',
      lastVisitedAt: '2026-12-06T00:00:00Z',
    });
  });

  it('round-trips valid backup JSON cleanly', async () => {
    const json = await exportLearnerBackup(db);
    const db2 = new AgentCraftDB(`restore-${Math.random().toString(36).slice(2)}`);
    const res = await importLearnerBackup(db2, json);
    expect(res.ok).toBe(true);
    expect(await db2.chapterProgress.get('ch-00-01')).toMatchObject({ status: 'completed' });
  });

  it('rejects malformed or incompatible-version JSON atomically without wiping existing records', async () => {
    const badInputs = [
      '{not-json',
      JSON.stringify({ schemaVersion: 999, data: {} }),
      JSON.stringify({ schemaVersion: 1, data: { chapterProgress: 'wrong' } }),
    ];
    for (const raw of badInputs) {
      const res = await importLearnerBackup(db, raw);
      expect(res.ok).toBe(false);
    }
    expect(await db.chapterProgress.get('ch-00-01')).toMatchObject({ status: 'completed' });
  });

  it('stores BYOK keys in sessionStorage by default and never touches localStorage unless opted in', () => {
    const sess = new Map<string, string>();
    const loc = new Map<string, string>();
    const makeStore = (m: Map<string, string>) => ({
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => {
        m.set(k, v);
      },
      removeItem: (k: string) => {
        m.delete(k);
      },
    });
    const ks = createByokKeyStore(makeStore(sess), makeStore(loc));
    ks.saveKey('openai', 'sk-test-123');
    expect(ks.getKey('openai')).toBe('sk-test-123');
    expect(loc.size).toBe(0);
    expect(sess.size).toBe(1);

    ks.saveKey('deepseek', 'sk-ds-999', true);
    expect(loc.size).toBe(1);
    expect(ks.getKey('deepseek')).toBe('sk-ds-999');

    ks.clearAll();
    expect(ks.getKey('openai')).toBeNull();
    expect(ks.getKey('deepseek')).toBeNull();
  });

  it('computes normalized 7-dimension radar (no chapter-only 100 exploit) and exports notes as Markdown', async () => {
    // Clicking all 4 Stage 0 chapters with 0 labs and 0 quizzes must cap at 30/100 (NOT 100!)
    const chaptersOnly = computeSkillRadar({
      chapterProgress: [1, 2, 3, 4].map((n) => ({
        chapterId: `ch-00-0${n}`,
        status: 'completed',
        lastVisitedAt: '2026-12-08T00:00:00Z',
      })),
      labSubmissions: [],
      quizAttempts: [],
    });
    expect(chaptersOnly[0].score).toBe(30);

    const radar = computeSkillRadar({
      chapterProgress: [{ chapterId: 'ch-00-01', status: 'completed', lastVisitedAt: '2026-12-06T00:00:00Z' }],
      labSubmissions: [
        {
          labId: 'lab-00-03',
          codeFiles: {},
          passedAssertions: 3,
          totalAssertions: 3,
          verifiedVia: 'pyodide_sim',
          updatedAt: '2026-12-06T00:00:00Z',
        },
      ],
      quizAttempts: [{ quizId: 'quiz-00-01', score: 100, answers: [1], completedAt: '2026-12-06T00:00:00Z' }],
    });
    expect(radar).toHaveLength(7);
    expect(radar.every((p) => p.score >= 0 && p.score <= 100)).toBe(true);
    // Stage 0 has 4 chapters, 4 labs, 4 quizzes: 1/4*30 + 1/4*45 + 1/4*25 = 25
    expect(radar[0].score).toBe(25);

    await db.notesAndBookmarks.put({
      id: 'n1',
      targetId: 'ch-00-01',
      title: 'KV Cache Note',
      markdown: 'Keep prefix static.',
      updatedAt: '2026-12-06T00:00:00Z',
    });
    const md = await exportNotesAsMarkdown(db);
    expect(md).toContain('# AgentCraft');
    expect(md).toContain('KV Cache Note');
    expect(md).toContain('Keep prefix static.');
  });
});
