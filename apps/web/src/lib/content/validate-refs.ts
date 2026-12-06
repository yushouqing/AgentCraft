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

export interface QuizRefCheck {
  id: string;
  questions?: Array<{
    id: string;
    options: string[];
    correctIndex: number;
  }>;
}

export interface ContentBundle {
  chapters: ChapterRefCheck[];
  cases: Array<{ id: string }>;
  extensions: Array<{ id: string; tier: 'L1' | 'L2' | 'L3' }>;
  quizzes: QuizRefCheck[];
  fixtures: string[];
}

export interface ContentValidationResult {
  ok: boolean;
  errors: string[];
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidIsoCalendarDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function checkDuplicates(label: string, items: Array<{ id: string }>, errors: string[]): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) {
      errors.push(`Duplicate ${label} id "${item.id}".`);
    }
    seen.add(item.id);
  }
}

export function validateContentIntegrity(bundle: ContentBundle): ContentValidationResult {
  const errors: string[] = [];

  checkDuplicates('chapter', bundle.chapters, errors);
  checkDuplicates('case', bundle.cases, errors);
  checkDuplicates('extension', bundle.extensions, errors);
  checkDuplicates('quiz', bundle.quizzes, errors);

  for (const quiz of bundle.quizzes) {
    for (const q of quiz.questions ?? []) {
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        errors.push(
          `Quiz ${quiz.id} question ${q.id}: correctIndex (${q.correctIndex}) out of bounds for ${q.options.length} options.`
        );
      }
    }
  }

  const caseIds = new Set(bundle.cases.map((c) => c.id));
  const extById = new Map(bundle.extensions.map((e) => [e.id, e]));
  const quizIds = new Set(bundle.quizzes.map((q) => q.id));
  const fixtureIds = new Set(bundle.fixtures);

  for (const ch of bundle.chapters) {
    if (!isValidIsoCalendarDate(ch.lastReviewedAt)) {
      errors.push(`Chapter ${ch.id}: invalid lastReviewedAt "${ch.lastReviewedAt}" (expected valid YYYY-MM-DD).`);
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
