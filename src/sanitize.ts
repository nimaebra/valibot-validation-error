import { formatPath } from './path.js';
import type { RedactPathsOption, ValiIssueLike } from './types.js';

const COUNT_ACTION_RE = /^(?:min_|max_)?(?:length|size|bytes|words|graphemes)$/;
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
  if (!raw || !raw.trim()) {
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

function matchPathPattern(path: string, pattern: string): boolean {
  if (pattern === path) return true;
  if (!pattern.includes('*')) return false;
  const rx = pattern.replace(/\*\*\.|\[\*\]|\*\*|\*|[.+?^${}()|[\]\\]/g, (tok) => {
    if (tok === '**.') return '(?:.*\\.)?';
    if (tok === '[*]') return '\\[[^\\]]+\\]';
    if (tok === '**') return '.*';
    if (tok === '*') return '[^.\\[\\]]*';
    return `\\${tok}`;
  });
  return new RegExp(`^${rx}$`).test(path);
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
  return redactPaths.some((rule) =>
    typeof rule === 'string' ? matchPathPattern(path, rule) : rule.test(path),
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
