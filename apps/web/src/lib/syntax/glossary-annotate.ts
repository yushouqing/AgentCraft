import { escapeHtml } from './highlight';

export interface GlossaryMatchSource {
  id: string;
  aliases: string[];
}

export interface GlossaryAnnotationResult {
  html: string;
  matchedIds: string[];
}

const SKIP_TAGS = new Set([
  'pre',
  'code',
  'a',
  'button',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'script',
  'style',
]);

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAsciiWordChar(ch: string): boolean {
  return /[A-Za-z0-9_]/.test(ch);
}

/**
 * Safely wraps the FIRST occurrence of each glossary term found in prose text nodes
 * (never inside <pre>, <code>, <a>, <button>, headings, or HTML tags/entities).
 */
export function annotateGlossaryHtml(
  html: string,
  terms: GlossaryMatchSource[]
): GlossaryAnnotationResult {
  if (!html || terms.length === 0) {
    return { html, matchedIds: [] };
  }

  const exactAliasToId = new Map<string, string>();
  const lowerAliasToId = new Map<string, string>();
  const aliasPatterns: string[] = [];
  const rawPairs: Array<{ alias: string; id: string }> = [];

  for (const t of terms) {
    for (const rawAlias of t.aliases) {
      const alias = rawAlias.trim();
      if (!alias || alias.length < 2) continue;
      // Avoid matching raw angle-bracket XML tags like <agent_status> as plain text (they are escaped as &lt;...&gt;)
      if (alias.includes('<') || alias.includes('>')) continue;
      rawPairs.push({ alias, id: t.id });
    }
  }

  rawPairs.sort((a, b) => b.alias.length - a.alias.length);
  const seenPatterns = new Set<string>();
  for (const { alias, id } of rawPairs) {
    const hasUpperAscii = /[A-Z]/.test(alias);
    if (hasUpperAscii) {
      if (exactAliasToId.has(alias)) continue;
      exactAliasToId.set(alias, id);
    } else {
      const key = alias.toLowerCase();
      if (lowerAliasToId.has(key)) continue;
      lowerAliasToId.set(key, id);
    }
    const escaped = escapeRegex(alias);
    const prefix = isAsciiWordChar(alias[0]) ? '(?<![A-Za-z0-9_])' : '';
    const suffix = isAsciiWordChar(alias[alias.length - 1]) ? '(?![A-Za-z0-9_])' : '';
    const pat = `${prefix}${escaped}${suffix}`;
    if (!seenPatterns.has(pat)) {
      seenPatterns.add(pat);
      aliasPatterns.push(pat);
    }
  }

  if (aliasPatterns.length === 0) {
    return { html, matchedIds: [] };
  }

  // Match either an HTML entity (pass through untouched) or one of our glossary aliases.
  // Case-sensitive regex ensures uppercase acronyms like "ReAct" never falsely match "React".
  const matcher = new RegExp(`(&[A-Za-z0-9#]+;)|(${aliasPatterns.join('|')})`, 'g');
  const usedIds = new Set<string>();
  const matchedOrder: string[] = [];

  // Split HTML into tags and text segments
  const parts = html.split(/(<[^>]+>)/g);
  let skipDepth = 0;

  const annotatedParts = parts.map((segment) => {
    if (!segment) return segment;
    if (segment.startsWith('<') && segment.endsWith('>')) {
      const closeMatch = segment.match(/^<\/\s*([a-zA-Z0-9]+)/);
      if (closeMatch) {
        if (SKIP_TAGS.has(closeMatch[1].toLowerCase()) && skipDepth > 0) {
          skipDepth -= 1;
        }
        return segment;
      }
      const openMatch = segment.match(/^<\s*([a-zA-Z0-9]+)/);
      if (openMatch && !segment.endsWith('/>')) {
        if (SKIP_TAGS.has(openMatch[1].toLowerCase())) {
          skipDepth += 1;
        }
      }
      return segment;
    }

    if (skipDepth > 0) return segment;

    return segment.replace(matcher, (full, entity: string | undefined, aliasMatch: string | undefined) => {
      if (entity) return entity;
      if (!aliasMatch) return full;
      const id = exactAliasToId.get(aliasMatch) ?? lowerAliasToId.get(aliasMatch.toLowerCase());
      if (!id || usedIds.has(id)) return full;
      usedIds.add(id);
      matchedOrder.push(id);
      return `<button type="button" class="glossary-term" data-glossary-id="${escapeHtml(id)}" title="点击查看小白大白话解释">${aliasMatch}</button>`;
    });
  });

  return {
    html: annotatedParts.join(''),
    matchedIds: matchedOrder,
  };
}
