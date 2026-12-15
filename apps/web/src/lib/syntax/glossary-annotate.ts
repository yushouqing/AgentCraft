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
 * OR standalone inline <code>term</code> elements (never inside <pre>, <a>, <button>, headings, or tags).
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
      // Convert angle-bracket XML tag aliases (e.g., <agent_status>) into HTML-escaped form
      const htmlAlias = alias.includes('<') || alias.includes('>') ? escapeHtml(alias) : alias;
      rawPairs.push({ alias: htmlAlias, id: t.id });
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

  // Match either an explicit alias first (so &lt;agent_status&gt; matches before generic entity skip)
  // or a standalone HTML entity (pass through untouched).
  const matcher = new RegExp(`(${aliasPatterns.join('|')})|(&[A-Za-z0-9#]+;)`, 'g');
  const usedIds = new Set<string>();
  const matchedOrder: string[] = [];

  const lookupId = (text: string): string | undefined =>
    exactAliasToId.get(text) ?? lowerAliasToId.get(text.toLowerCase());

  // Split HTML into tags and text segments
  const parts = html.split(/(<[^>]+>)/g);
  let skipDepth = 0;
  let inCodeDepth = 0;
  const out: string[] = [];

  for (let i = 0; i < parts.length; i += 1) {
    const segment = parts[i];
    if (!segment) continue;

    if (segment.startsWith('<') && segment.endsWith('>')) {
      const closeMatch = segment.match(/^<\/\s*([a-zA-Z0-9]+)/);
      if (closeMatch) {
        const tag = closeMatch[1].toLowerCase();
        if (tag === 'code' && inCodeDepth > 0) inCodeDepth -= 1;
        if (SKIP_TAGS.has(tag) && skipDepth > 0) skipDepth -= 1;
        out.push(segment);
        continue;
      }

      const openMatch = segment.match(/^<\s*([a-zA-Z0-9]+)/);
      if (openMatch && !segment.endsWith('/>')) {
        const tag = openMatch[1].toLowerCase();

        // Annotate standalone inline <code>term</code> when NOT inside <pre>/heading/link
        if (
          tag === 'code' &&
          skipDepth === 0 &&
          inCodeDepth === 0 &&
          i + 2 < parts.length &&
          /^<\/\s*code\s*>$/i.test(parts[i + 2])
        ) {
          const inner = parts[i + 1].trim();
          const id = lookupId(inner);
          if (id && !usedIds.has(id)) {
            usedIds.add(id);
            matchedOrder.push(id);
            out.push(
              `<button type="button" class="glossary-term" data-glossary-id="${escapeHtml(id)}" title="点击查看小白大白话解释">${segment}${parts[i + 1]}${parts[i + 2]}</button>`
            );
            i += 2;
            continue;
          }
        }

        if (tag === 'code') inCodeDepth += 1;
        if (SKIP_TAGS.has(tag)) skipDepth += 1;
      }
      out.push(segment);
      continue;
    }

    if (skipDepth > 0 || inCodeDepth > 0) {
      out.push(segment);
      continue;
    }

    out.push(
      segment.replace(matcher, (full, aliasMatch: string | undefined, entity: string | undefined) => {
        if (entity) return entity;
        if (!aliasMatch) return full;
        const id = lookupId(aliasMatch);
        if (!id || usedIds.has(id)) return full;
        usedIds.add(id);
        matchedOrder.push(id);
        return `<button type="button" class="glossary-term" data-glossary-id="${escapeHtml(id)}" title="点击查看小白大白话解释">${aliasMatch}</button>`;
      })
    );
  }

  return {
    html: out.join(''),
    matchedIds: matchedOrder,
  };
}
