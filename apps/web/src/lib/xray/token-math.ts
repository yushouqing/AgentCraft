export interface TokenChunk {
  index: number;
  text: string;
  kind: 'cjk' | 'word' | 'number' | 'punct';
}

const TOKEN_SPLIT_RE = /[\u4e00-\u9fff]|\d+(?:\.\d+)?|[A-Za-z_][A-Za-z0-9_]*|[^\s]/g;

export function estimateTokens(text: string): TokenChunk[] {
  const matches = text.match(TOKEN_SPLIT_RE) ?? [];
  return matches.map((chunk, index) => {
    let kind: TokenChunk['kind'] = 'punct';
    if (/^[\u4e00-\u9fff]$/.test(chunk)) kind = 'cjk';
    else if (/^\d/.test(chunk)) kind = 'number';
    else if (/^[A-Za-z_]/.test(chunk)) kind = 'word';
    return { index, text: chunk, kind };
  });
}

export function softmaxWithTemperature(logits: number[], temperature: number): number[] {
  if (logits.length === 0) return [];
  if (temperature <= 0.001) {
    let maxIdx = 0;
    for (let i = 1; i < logits.length; i++) {
      if (logits[i] > logits[maxIdx]) maxIdx = i;
    }
    return logits.map((_, i) => (i === maxIdx ? 1 : 0));
  }

  const scaled = logits.map((x) => x / temperature);
  const maxVal = Math.max(...scaled);
  const exps = scaled.map((x) => Math.exp(x - maxVal));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}
