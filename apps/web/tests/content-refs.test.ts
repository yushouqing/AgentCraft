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

  it('fails on invalid ISO date lastReviewedAt', () => {
    const broken = structuredClone(validBundle);
    broken.chapters[0].lastReviewedAt = '2026/12/06';
    const res = validateContentIntegrity(broken);
    expect(res.ok).toBe(false);
    expect(res.errors.join(' ')).toContain('lastReviewedAt');
  });
});
