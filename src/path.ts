import type { IssuePathItemLike, PathFormat } from './types.js';

const IDENT_RE = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

export function findSetIndex(input: unknown, value: unknown): number {
  if (!(input instanceof Set)) return -1;
  let idx = 0;
  for (const item of input) {
    if (Object.is(item, value)) return idx;
    idx++;
  }
  return -1;
}

function formatKeyValue(item: IssuePathItemLike, format: PathFormat, isFirst: boolean): string {
  if (item.type === 'set') {
    const idx = findSetIndex(item.input, item.value);
    if (format === 'pointer') return idx >= 0 ? `/${idx}` : '/-';
    return idx >= 0 ? `[${idx}]` : '[*]';
  }

  const key = item.key;
  if (typeof key === 'string') {
    if (format === 'pointer') {
      return `/${key.replace(/~/g, '~0').replace(/\//g, '~1')}`;
    }
    if (
      format === 'dot' &&
      (item.type === 'object' || item.type === 'unknown') &&
      IDENT_RE.test(key)
    ) {
      return isFirst ? key : `.${key}`;
    }
    return `["${key.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"]`;
  }

  let token: string;
  if (typeof key === 'number' || typeof key === 'bigint') {
    token = String(key);
  } else if (typeof key === 'symbol') {
    token = Symbol.prototype.toString.call(key);
    if (format === 'pointer') {
      return `/${token.replace(/~/g, '~0').replace(/\//g, '~1')}`;
    }
  } else {
    token = key !== null && typeof key === 'object' ? '<object>' : '<unknown>';
  }

  return format === 'pointer' ? `/${token}` : `[${token}]`;
}

/**
 * Formats a Valibot `path` array into dot, bracket, or RFC 6901 JSON Pointer notation.
 * Returns `undefined` when `path` is missing or empty.
 *
 * @example
 * ```ts
 * formatPath(issue.path, 'pointer'); // '/meta/a~1b~0c'
 * ```
 */
export function formatPath(
  path: readonly IssuePathItemLike[] | undefined,
  format: PathFormat = 'dot',
): string | undefined {
  if (!path || path.length === 0) return undefined;

  let out = '';
  for (let i = 0; i < path.length; i++) {
    const item = path[i];
    if (item) out += formatKeyValue(item, format, i === 0);
  }

  const last = path[path.length - 1];
  if (
    format !== 'pointer' &&
    last &&
    last.origin === 'key' &&
    (last.type === 'map' || last.value !== undefined)
  ) {
    out += ' (key)';
  }

  return out;
}
