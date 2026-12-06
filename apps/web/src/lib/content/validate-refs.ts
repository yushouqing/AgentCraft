export interface ChapterRefCheck {
  id: string;
  masteryLevel: 'L1' | 'L2' | 'L3' | 'L4';
  stage: number;
  order: number;
  title: string;
  maturity: 'production' | 'frontier' | 'mixed';
  lastReviewedAt: string;
  caseIds: string[];
  labIds: string[];
  extensionTiers: {
    l1Ids: string[];
    l2Ids: string[];
    l3Ids: string[];
  };
  quizId: string;
}

export interface ContentBundle {
  chapters: ChapterRefCheck[];
  cases: Array<{ id: string }>;
  extensions: Array<{ id: string; tier: 'L1' | 'L2' | 'L3' }>;
  quizzes: Array<{ id: string }>;
  fixtures: string[];
}

export interface ContentValidationResult {
  ok: boolean;
  errors: string[];
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateContentIntegrity(bundle: ContentBundle): ContentValidationResult {
  const errors: string[] = [];
  const caseIds = new Set(bundle.cases.map((c) => c.id));
  const extById = new Map(bundle.extensions.map((e) => [e.id, e]));
  const quizIds = new Set(bundle.quizzes.map((q) => q.id));
  const fixtureIds = new Set(bundle.fixtures);

  for (const ch of bundle.chapters) {
    if (!ISO_DATE_RE.test(ch.lastReviewedAt)) {
      errors.push(`Chapter ${ch.id}: invalid lastReviewedAt "${ch.lastReviewedAt}" (expected YYYY-MM-DD).`);
    }

    if (ch.caseIds.length === 0) {
      errors.push(`Chapter ${ch.id}: caseIds must contain at least one case.`);
    }
    for (const cid of ch.caseIds) {
      if (!caseIds.has(cid)) {
        errors.push(`Chapter ${ch.id}: missing referenced caseId "${cid}".`);
      }
    }

    for (const lid of ch.labIds) {
      if (!fixtureIds.has(lid)) {
        errors.push(`Chapter ${ch.id}: missing referenced labId fixture "${lid}".`);
      }
    }

    if (!quizIds.has(ch.quizId)) {
      errors.push(`Chapter ${ch.id}: missing referenced quizId "${ch.quizId}".`);
    }

    const tierChecks: Array<{ key: 'l1Ids' | 'l2Ids' | 'l3Ids'; expectedTier: 'L1' | 'L2' | 'L3' }> = [
      { key: 'l1Ids', expectedTier: 'L1' },
      { key: 'l2Ids', expectedTier: 'L2' },
      { key: 'l3Ids', expectedTier: 'L3' },
    ];

    for (const { key, expectedTier } of tierChecks) {
      const ids = ch.extensionTiers[key];
      if (!ids || ids.length === 0) {
        errors.push(`Chapter ${ch.id}: extensionTiers.${key} must not be empty.`);
        continue;
      }
      for (const eid of ids) {
        const ext = extById.get(eid);
        if (!ext) {
          errors.push(`Chapter ${ch.id}: missing referenced extension "${eid}" in ${key}.`);
        } else if (ext.tier !== expectedTier) {
          errors.push(
            `Chapter ${ch.id}: extension "${eid}" in ${key} has tier "${ext.tier}", expected "${expectedTier}".`
          );
        }
      }
    }
  }

  return { ok: errors.length === 0, errors };
}
