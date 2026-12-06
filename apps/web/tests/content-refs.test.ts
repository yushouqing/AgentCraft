import { describe, expect, it } from 'vitest';
import { validateContentIntegrity } from '../src/lib/content/validate-refs';

describe('validateContentIntegrity', () => {
  const validBundle = {
    chapters: [
      {
        id: 'ch-00-01',
        masteryLevel: 'L1' as const,
        stage: 0,
        order: 1,
        title: '零基础初识 AI Agent',
        maturity: 'production' as const,
        lastReviewedAt: '2026-12-06',
        caseIds: ['case-00-01'],
        labIds: ['lab-00-03'],
        extensionTiers: {
          l1Ids: ['ext-00-l1'],
          l2Ids: ['ext-00-l2'],
          l3Ids: ['ext-00-l3'],
        },
        quizId: 'quiz-00-01',
      },
    ],
    cases: [{ id: 'case-00-01' }],
    extensions: [
      { id: 'ext-00-l1', tier: 'L1' as const },
      { id: 'ext-00-l2', tier: 'L2' as const },
      { id: 'ext-00-l3', tier: 'L3' as const },
    ],
    quizzes: [{ id: 'quiz-00-01' }],
    fixtures: ['lab-00-03'],
  };

  it('accepts a complete, cross-referenced bundle', () => {
    expect(validateContentIntegrity(validBundle)).toEqual({ ok: true, errors: [] });
  });

  it('fails when any extension tier (L1/L2/L3) is empty', () => {
    const broken = structuredClone(validBundle);
    broken.chapters[0].extensionTiers.l3Ids = [];
    const res = validateContentIntegrity(broken);
    expect(res.ok).toBe(false);
    expect(res.errors.join(' ')).toContain('l3Ids');
  });

  it('fails when caseId, labId, quizId, or extensionId is missing or tier mismatches', () => {
    const broken = structuredClone(validBundle);
    broken.chapters[0].caseIds = ['missing-case'];
    broken.chapters[0].extensionTiers.l1Ids = ['ext-00-l2'];
    broken.chapters[0].labIds = ['missing-lab'];
    const res = validateContentIntegrity(broken);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('fails on invalid ISO date or impossible calendar date lastReviewedAt', () => {
    const brokenFormat = structuredClone(validBundle);
    brokenFormat.chapters[0].lastReviewedAt = '2026/12/06';
    expect(validateContentIntegrity(brokenFormat).ok).toBe(false);

    const impossibleDate = structuredClone(validBundle);
    impossibleDate.chapters[0].lastReviewedAt = '2026-02-30';
    const res = validateContentIntegrity(impossibleDate);
    expect(res.ok).toBe(false);
    expect(res.errors.join(' ')).toContain('2026-02-30');
  });

  it('fails on duplicate IDs and out-of-range quiz correctIndex', () => {
    const dupBundle = structuredClone(validBundle);
    dupBundle.cases.push({ id: 'case-00-01' });
    const dupRes = validateContentIntegrity(dupBundle);
    expect(dupRes.ok).toBe(false);
    expect(dupRes.errors.join(' ')).toContain('Duplicate');

    const badQuizBundle = {
      ...validBundle,
      quizzes: [
        {
          id: 'quiz-00-01',
          questions: [{ id: 'q1', options: ['A', 'B'], correctIndex: 2 }],
        },
      ],
    };
    const quizRes = validateContentIntegrity(badQuizBundle);
    expect(quizRes.ok).toBe(false);
    expect(quizRes.errors.join(' ')).toContain('correctIndex');
  });

  it('fails on duplicate quiz question IDs, duplicate (stage, order), empty pyodide labIds, and NaN correctIndex', () => {
    const broken = {
      ...structuredClone(validBundle),
      chapters: [
        { ...structuredClone(validBundle.chapters[0]), labKind: 'pyodide' as const, labIds: [] },
        { ...structuredClone(validBundle.chapters[0]), id: 'ch-00-01-dup-order', labKind: 'pyodide' as const },
      ],
      quizzes: [
        {
          id: 'quiz-00-01',
          questions: [
            { id: 'q1', options: ['A', 'B'], correctIndex: Number.NaN },
            { id: 'q1', options: ['C', 'D'], correctIndex: 0 },
          ],
        },
      ],
    };
    const res = validateContentIntegrity(broken);
    expect(res.ok).toBe(false);
    const joined = res.errors.join(' ');
    expect(joined).toContain('labIds');
    expect(joined).toContain('stage 0 order 1');
    expect(joined).toContain('Duplicate question');
    expect(joined).toContain('correctIndex');
  });

  it('validates t3_cli chapters require cliCommand referencing labId and registered t3LabIds', () => {
    const brokenT3 = {
      ...structuredClone(validBundle),
      chapters: [
        {
          ...structuredClone(validBundle.chapters[0]),
          id: 'ch-02-04',
          labKind: 't3_cli' as const,
          labIds: ['lab-02-99'],
          cliCommand: 'uv --directory labs run agent-lab verify lab-02-04',
        },
      ],
      t3LabIds: ['lab-02-04'],
    };
    const res = validateContentIntegrity(brokenT3);
    expect(res.ok).toBe(false);
    const joined = res.errors.join(' ');
    expect(joined).toContain('lab-02-99');
    expect(joined).toContain('cliCommand');
  });
});
