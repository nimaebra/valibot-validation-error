import { formatPath } from './path.js';
import type { RedactPathsOption, ValiIssueLike } from './types.js';

const COUNT_ACTION_RE = /^(?:min_|max_)?(?:length|size|bytes|words|graphemes)$/;
const BRACKET_KEY_RE = /\["((?:[^"\\]|\\.)*)"\]/g;
const WILDCARD_MAP: Record<string, string> = {
  '**.': '(?:.*\\.)?',
  '[*]': '\\[[^\\]]+\\]',
  '**': '.*',
  '*': '[^.\\[\\]]*',
};
const patternCache = new Map<string, RegExp>();

const SAFE_RECEIVED_TOKENS = new Set([
  'Object',
  'Array',
  'Date',
  'Map',
  'Set',
  'RegExp',
  'Function',
  'Symbol',
  'null',
  'undefined',
  'NaN',
  'Infinity',
  '-Infinity',
  'unknown',
]);

function getSafeTypeName(input: unknown): string {
  if (input === null) return 'null';
  if (Array.isArray(input)) return 'Array';
  const t = typeof input;
  return t === 'object' ? 'Object' : t;
}

/**
 * Returns a privacy-safe issue message.
 * Strips or replaces Valibot's default raw `received` literal suffixes when `includeReceived` is `false`.
 */
export function sanitizeIssueMessage(issue: ValiIssueLike, includeReceived: boolean): string {
  const raw = issue.message;
  if (!raw?.trim()) {
    return issue.expected ? `Expected ${issue.expected}` : `Invalid ${issue.type || 'input'}`;
  }

  if (includeReceived) return raw;

  const received = issue.received;
  if (!received || COUNT_ACTION_RE.test(issue.type) || SAFE_RECEIVED_TOKENS.has(received)) {
    return raw;
  }

  const butReceived = ` but received ${received}`;
  if (raw.endsWith(butReceived)) {
    return `${raw.slice(0, -butReceived.length)} but received ${getSafeTypeName(issue.input)}`;
  }

  const colonReceived = `: Received ${received}`;
  if (raw.endsWith(colonReceived)) {
    return raw.slice(0, -colonReceived.length);
  }

  return raw;
}

/** Uppercases the first character only when it is an ASCII lowercase letter. */
export function capitalizeFirst(text: string): string {
  const code = text.charCodeAt(0);
  return code >= 97 && code <= 122 ? String.fromCharCode(code - 32) + text.slice(1) : text;
}

/** Strips a single trailing period (leaving ellipses like `..` or `...` intact). */
export function stripTrailingPeriod(text: string): string {
  return text.endsWith('.') && !text.endsWith('..') ? text.slice(0, -1) : text;
}

function compilePathPattern(pattern: string): RegExp {
  let compiled = patternCache.get(pattern);
  if (!compiled) {
    const rx = pattern.replace(
      /\*\*\.|\[\*\]|\*\*|\*|[.+?^${}()|[\]\\]/g,
      (tok) => WILDCARD_MAP[tok] ?? `\\${tok}`,
    );
    compiled = new RegExp(`^${rx}$`);
    if (patternCache.size >= 256) patternCache.clear();
    patternCache.set(pattern, compiled);
  }
  return compiled;
}

function matchPath(path: string, rule: string | RegExp): boolean {
  if (typeof rule === 'string') {
    return rule === path || (rule.includes('*') && compilePathPattern(rule).test(path));
  }
  // `g` and `y` patterns remember their position, which would skip every other match.
  rule.lastIndex = 0;
  return rule.test(path);
}

/**
 * Checks whether an issue path matches the configured `redactPaths` rule.
 * When `true`, raw received literal values are redacted even if `includeReceived` is `true`.
 */
export function shouldRedactPath(
  path: string | undefined,
  issue: ValiIssueLike,
  redactPaths?: RedactPathsOption,
): boolean {
  if (!redactPaths) return false;
  if (typeof redactPaths === 'function') return redactPaths(path, issue);
  if (!path) return false;
  const norm = path.includes('["')
    ? path.replace(
        BRACKET_KEY_RE,
        (_, k: string, i: number) => (i ? '.' : '') + k.replace(/\\(.)/g, '$1'),
      )
    : path;
  return redactPaths.some(
    (rule) => matchPath(path, rule) || (norm !== path && matchPath(norm, rule)),
  );
}

/** Checks `includeReceived` and `redactPaths` together before sanitizing an issue message. */
export function resolveIssueMessage(
  issue: ValiIssueLike,
  includeReceived: boolean,
  redactPaths?: RedactPathsOption,
): string {
  const allow =
    includeReceived &&
    (!redactPaths || !shouldRedactPath(formatPath(issue.path, 'dot'), issue, redactPaths));
  return sanitizeIssueMessage(issue, allow);
}
