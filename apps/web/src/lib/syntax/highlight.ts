const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

const NAMED_UNESCAPE: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
};

export function unescapeHtml(input: string): string {
  // Single-pass decoder handling named, decimal (&#60;), and hex (&#x3C;) entities without double-decoding
  return input.replace(/&(amp|lt|gt|quot|apos);|&#(\d+);|&#x([0-9a-fA-F]+);/g, (full, _named, dec, hex) => {
    if (dec !== undefined) {
      const cp = Number.parseInt(dec, 10);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
    }
    if (hex !== undefined) {
      const cp = Number.parseInt(hex, 16);
      return cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : full;
    }
    return NAMED_UNESCAPE[full] ?? full;
  });
}

type LangFamily = 'python' | 'csharp' | 'js' | 'json' | 'yaml' | 'bash' | 'sql' | 'http' | 'plain';

function normalizeLang(raw?: string): LangFamily {
  const l = (raw ?? '').trim().toLowerCase();
  if (l === 'py' || l === 'python') return 'python';
  if (l === 'cs' || l === 'csharp' || l === 'c#') return 'csharp';
  if (l === 'ts' || l === 'tsx' || l === 'typescript' || l === 'js' || l === 'jsx' || l === 'javascript') return 'js';
  if (l === 'json' || l === 'jsonc') return 'json';
  if (l === 'yaml' || l === 'yml') return 'yaml';
  if (l === 'bash' || l === 'sh' || l === 'shell' || l === 'zsh' || l === 'powershell' || l === 'ps1') return 'bash';
  if (l === 'sql') return 'sql';
  if (l === 'http') return 'http';
  return 'plain';
}

const PY_KEYWORDS = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue',
  'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in',
  'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield',
]);

const PY_BUILTINS = new Set([
  'dict', 'list', 'set', 'tuple', 'str', 'int', 'float', 'bool', 'bytes', 'any', 'all', 'len',
  'range', 'enumerate', 'zip', 'sum', 'min', 'max', 'round', 'print', 'isinstance', 'type',
  'Exception', 'ValueError', 'RuntimeError', 'KeyError', 'TypeError', 'PermissionError', 'Path',
]);

const CS_KEYWORDS = new Set([
  'abstract', 'as', 'async', 'await', 'base', 'bool', 'break', 'byte', 'case', 'catch', 'char',
  'class', 'const', 'continue', 'decimal', 'default', 'do', 'double', 'else', 'enum', 'false',
  'finally', 'float', 'for', 'foreach', 'if', 'in', 'init', 'int', 'interface', 'internal', 'is',
  'lock', 'long', 'namespace', 'new', 'null', 'object', 'override', 'params', 'private', 'protected',
  'public', 'readonly', 'record', 'ref', 'required', 'return', 'sealed', 'short', 'static', 'string',
  'struct', 'switch', 'this', 'throw', 'true', 'try', 'typeof', 'using', 'var', 'virtual', 'void',
  'while', 'with',
]);

const JS_KEYWORDS = new Set([
  'as', 'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'default',
  'delete', 'do', 'else', 'enum', 'export', 'extends', 'false', 'finally', 'for', 'from',
  'function', 'if', 'implements', 'import', 'in', 'instanceof', 'interface', 'let', 'new', 'null',
  'of', 'private', 'protected', 'public', 'readonly', 'return', 'static', 'super', 'switch',
  'this', 'throw', 'true', 'try', 'type', 'typeof', 'undefined', 'var', 'void', 'while', 'yield',
]);

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'JOIN', 'LEFT', 'RIGHT',
  'INNER', 'OUTER', 'ON', 'GROUP', 'BY', 'ORDER', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'HAVING',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'DISTINCT', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
  'DELETE', 'CREATE', 'TABLE', 'DROP', 'ALTER', 'UNION', 'WITH', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
]);

const BASH_KEYWORDS = new Set([
  'if', 'then', 'else', 'elif', 'fi', 'for', 'in', 'do', 'done', 'while', 'case', 'esac',
  'export', 'local', 'return', 'exit', 'uv', 'python', 'pytest', 'pnpm', 'npm', 'git', 'docker', 'curl', 'dotnet',
]);

function highlightTokenized(code: string, pattern: RegExp, classify: (match: RegExpExecArray) => string | null): string {
  let out = '';
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  pattern.lastIndex = 0;
  while ((m = pattern.exec(code)) !== null) {
    if (m.index > lastIndex) {
      out += escapeHtml(code.slice(lastIndex, m.index));
    }
    const cls = classify(m);
    const text = escapeHtml(m[0]);
    out += cls ? `<span class="${cls}">${text}</span>` : text;
    lastIndex = pattern.lastIndex;
    if (m[0].length === 0) {
      pattern.lastIndex += 1;
    }
  }
  if (lastIndex < code.length) {
    out += escapeHtml(code.slice(lastIndex));
  }
  return out;
}

export function highlightCode(code: string, lang?: string): string {
  const family = normalizeLang(lang);
  if (family === 'plain') {
    return escapeHtml(code);
  }

  if (family === 'python') {
    const pyRe = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[furbFURB]?"(?:\\.|[^"\\\n])*"|[furbFURB]?'(?:\\.|[^'\\\n])*')|(@[A-Za-z_][\w.]*)|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;
    return highlightTokenized(code, pyRe, (m) => {
      if (m[1]) return 'tok-com';
      if (m[2]) return 'tok-str';
      if (m[3]) return 'tok-dec';
      if (m[4]) return 'tok-num';
      if (m[5]) {
        if (PY_KEYWORDS.has(m[5])) return 'tok-kw';
        if (PY_BUILTINS.has(m[5])) return 'tok-type';
        if (/^[A-Z][A-Za-z0-9_]*$/.test(m[5])) return 'tok-type';
      }
      return null;
    });
  }

  if (family === 'csharp') {
    const csRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(\$@?"(?:""|\\.|[^"\\\n])*"|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?[mMfFdDlL]?\b)|(\b[A-Za-z_]\w*\b)/g;
    return highlightTokenized(code, csRe, (m) => {
      if (m[1]) return 'tok-com';
      if (m[2]) return 'tok-str';
      if (m[3]) return 'tok-num';
      if (m[4]) {
        if (CS_KEYWORDS.has(m[4])) return 'tok-kw';
        if (/^[A-Z][A-Za-z0-9_]*$/.test(m[4])) return 'tok-type';
      }
      return null;
    });
  }

  if (family === 'js') {
    const jsRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_$][\w$]*\b)/g;
    return highlightTokenized(code, jsRe, (m) => {
      if (m[1]) return 'tok-com';
      if (m[2]) return 'tok-str';
      if (m[3]) return 'tok-num';
      if (m[4]) {
        if (JS_KEYWORDS.has(m[4])) return 'tok-kw';
        if (/^[A-Z][A-Za-z0-9_]*$/.test(m[4])) return 'tok-type';
      }
      return null;
    });
  }

  if (family === 'json') {
    const jsonRe = /("(?:\\.|[^"\\\n])*")(\s*:)?|(\b(?:true|false|null)\b)|(-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)/g;
    return highlightTokenized(code, jsonRe, (m) => {
      if (m[1] && m[2]) return 'tok-key';
      if (m[1]) return 'tok-str';
      if (m[3]) return 'tok-kw';
      if (m[4]) return 'tok-num';
      return null;
    });
  }

  if (family === 'yaml') {
    const yamlRe = /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(^[\t ]*[A-Za-z_][\w.-]*(?=\s*:))|(\b(?:true|false|null)\b)|(\b\d+(?:\.\d+)?\b)/gm;
    return highlightTokenized(code, yamlRe, (m) => {
      if (m[1]) return 'tok-com';
      if (m[2]) return 'tok-str';
      if (m[3]) return 'tok-key';
      if (m[4]) return 'tok-kw';
      if (m[5]) return 'tok-num';
      return null;
    });
  }

  if (family === 'sql') {
    const sqlRe = /(--[^\n]*)|('(?:''|[^'])*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_]\w*\b)/g;
    return highlightTokenized(code, sqlRe, (m) => {
      if (m[1]) return 'tok-com';
      if (m[2]) return 'tok-str';
      if (m[3]) return 'tok-num';
      if (m[4] && SQL_KEYWORDS.has(m[4].toUpperCase())) return 'tok-kw';
      return null;
    });
  }

  if (family === 'http') {
    const httpRe = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|HTTP\/\d(?:\.\d)?)|^([A-Za-z-]+)(?=:)|("(?:\\.|[^"\\\n])*")|(\b\d{3}\b)/gm;
    return highlightTokenized(code, httpRe, (m) => {
      if (m[1]) return 'tok-kw';
      if (m[2]) return 'tok-key';
      if (m[3]) return 'tok-str';
      if (m[4]) return 'tok-num';
      return null;
    });
  }

  // bash / shell
  const bashRe = /(#[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:[^'\n])*')|(--?[A-Za-z0-9_-]+)|(\b[A-Za-z_][\w-]*\b)/g;
  return highlightTokenized(code, bashRe, (m) => {
    if (m[1]) return 'tok-com';
    if (m[2]) return 'tok-str';
    if (m[3]) return 'tok-dec';
    if (m[4] && BASH_KEYWORDS.has(m[4])) return 'tok-kw';
    return null;
  });
}

export interface HeadingTocItem {
  id: string;
  level: 2 | 3;
  text: string;
}

export function extractHeadingsFromHtml(html: string): HeadingTocItem[] {
  const items: HeadingTocItem[] = [];
  const re = /<h([23])\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const level = Number(m[1]) as 2 | 3;
    const id = m[2];
    const text = unescapeHtml(m[3].replace(/<[^>]+>/g, '')).trim();
    if (text) items.push({ id, level, text });
  }
  return items;
}

export function highlightMarkdownHtml(html: string, addHeadingAnchors = true): string {
  let headingCounter = 0;
  const withAnchors = addHeadingAnchors
    ? html.replace(/<h([23])>([\s\S]*?)<\/h\1>/gi, (_full, level: string, inner: string) => {
        headingCounter += 1;
        return `<h${level} id="sec-${headingCounter}" class="scroll-mt-20">${inner}</h${level}>`;
      })
    : html;

  const highlighted = withAnchors.replace(
    /<pre><code class="language-([a-zA-Z0-9_+#-]+)">([\s\S]*?)<\/code><\/pre>/g,
    (_full, rawLang: string, encodedCode: string) => {
      const lang = String(rawLang).toLowerCase();
      const rawCode = unescapeHtml(encodedCode);
      const codeHtml = highlightCode(rawCode, lang);
      const badge = lang && lang !== 'text' ? `<span class="code-lang-badge">${escapeHtml(lang)}</span>` : '';
      return `<pre class="code-block" data-lang="${escapeHtml(lang)}">${badge}<code class="language-${escapeHtml(lang)}">${codeHtml}</code></pre>`;
    }
  );

  return highlighted.replace(
    /<table(\b[^>]*)>([\s\S]*?)<\/table>/gi,
    '<div class="overflow-x-auto"><table$1>$2</table></div>'
  );
}
