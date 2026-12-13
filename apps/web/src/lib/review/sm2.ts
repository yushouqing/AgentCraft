import type { ReviewCardRecord } from '@/store/db';

export type Sm2Rating = 1 | 3 | 5;

/**
 * Simplified SM-2 spaced-repetition scheduler.
 * - rating 1: forgot -> reset repetitions, review again in 1 day
 * - rating 3: hard/fuzzy -> gentle interval growth (1d -> 3d -> *1.3)
 * - rating 5: easy/instant recall -> standard exponential spacing (1d -> 6d -> *easeFactor)
 */
export function scheduleSm2Review(
  card: ReviewCardRecord,
  rating: Sm2Rating,
  now: Date = new Date()
): ReviewCardRecord {
  let easeFactor = card.easeFactor || 2.5;
  let repetitions = card.repetitions || 0;
  let intervalDays = card.intervalDays || 1;

  if (rating === 1) {
    repetitions = 0;
    intervalDays = 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
  } else if (rating === 3) {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 2;
    else if (repetitions === 2) intervalDays = 3;
    else intervalDays = Math.max(2, Math.round(intervalDays * 0.85));
    easeFactor = Math.max(1.3, Number((easeFactor - 0.05).toFixed(2)));
  } else {
    repetitions += 1;
    if (repetitions === 1) intervalDays = 4;
    else if (repetitions === 2) intervalDays = 7;
    else intervalDays = Math.max(7, Math.round(intervalDays * easeFactor));
    easeFactor = Math.min(3.5, Number((easeFactor + 0.1).toFixed(2)));
  }

  const next = new Date(now.getTime() + intervalDays * 24 * 60 * 60 * 1000);
  return {
    ...card,
    easeFactor,
    repetitions,
    intervalDays,
    nextReviewAt: next.toISOString(),
    updatedAt: now.toISOString(),
  };
}

export function isCardDue(card: ReviewCardRecord, now: Date = new Date()): boolean {
  return new Date(card.nextReviewAt).getTime() <= now.getTime();
}
