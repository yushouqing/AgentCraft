export interface DiffLine {
  kind: 'same' | 'removed' | 'added';
  text: string;
}

/**
 * Compute a clean line-level LCS diff comparing the learner's current code (left/removed)
 * against the reference solution (right/added).
 */
export function computeLineDiff(leftCode: string, rightCode: string): DiffLine[] {
  const a = leftCode.replace(/\r\n/g, '\n').split('\n');
  const b = rightCode.replace(/\r\n/g, '\n').split('\n');
  const m = a.length;
  const n = b.length;

  // Guard against huge or heavily asymmetric inputs with a simple fallback
  if (m > 2000 || n > 2000 || m * n > 250_000) {
    return [
      ...a.map((text): DiffLine => ({ kind: 'removed', text })),
      ...b.map((text): DiffLine => ({ kind: 'added', text })),
    ];
  }

  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: 'removed', text: a[i] });
      i += 1;
    } else {
      out.push({ kind: 'added', text: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    out.push({ kind: 'removed', text: a[i] });
    i += 1;
  }
  while (j < n) {
    out.push({ kind: 'added', text: b[j] });
    j += 1;
  }
  return out;
}
