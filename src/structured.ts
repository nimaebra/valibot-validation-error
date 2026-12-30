import { extractIssues } from './input.js';
import { formatIssuesToArray } from './message-builder.js';
import { formatPath as defaultFormatPath, findSetIndex } from './path.js';
import {
  capitalizeFirst,
  resolveIssueMessage,
  sanitizeIssueMessage,
  shouldRedactPath,
} from './sanitize.js';
import { type ExpandedIssueNode, expandIssues } from './sub-issues.js';
import type {
  FieldLookupOptions,
  FlatValidationErrors,
  IssuePathItemLike,
  IssueSource,
  MessageBuilderOptions,
  NestedFormatOptions,
  NestedValidationErrors,
  RedactPathsOption,
  SerializedIssue,
  StructuredFormatOptions,
  ValiIssueLike,
} from './types.js';

const hasOwn = Object.prototype.hasOwnProperty;

/** Defines an own data property safely so keys like `__proto__` never pollute `Object.prototype`. */
export function defineSafeProp<T>(target: object, key: string, value: T): void {
  Object.defineProperty(target, key, {
    value,
    writable: true,
    enumerable: true,
    configurable: true,
  });
}

/**
 * Converts any `IssueSource` (`issues[]`, `SafeParseResult`, `ValiError`, or `ValidationError`)
 * into an array of formatted strings (without prefix).
 *
 * @example
 * ```ts
 * const messages = toArray(result);
 * ```
 */
export function toArray(input: IssueSource, options?: MessageBuilderOptions): string[] {
  return formatIssuesToArray(extractIssues(input), options);
}

function formatKey(
  issue: ValiIssueLike,
  options?: Pick<StructuredFormatOptions, 'pathFormat' | 'formatPath'>,
): string | undefined {
  if (!issue.path || issue.path.length === 0) return undefined;
  const formatted = options?.formatPath
    ? options.formatPath(issue.path, issue)
    : defaultFormatPath(issue.path, options?.pathFormat ?? 'dot');
  return formatted || undefined;
}

function formatIssueText(
  issue: ValiIssueLike,
  opts: {
    includeReceived: boolean;
    redactPaths?: RedactPathsOption;
    capitalize: boolean;
  },
): string {
  const raw = resolveIssueMessage(issue, opts.includeReceived, opts.redactPaths);
  return opts.capitalize ? capitalizeFirst(raw) : raw;
}

function pushUnique(target: string[], msg: string, deduplicate: boolean): void {
  if (!deduplicate || !target.includes(msg)) target.push(msg);
}

function addEntry(
  out: FlatValidationErrors,
  key: string | undefined,
  msg: string,
  dedup: boolean,
): void {
  if (!key) {
    pushUnique(out.root, msg, dedup);
    return;
  }
  let bucket: string[] | undefined = hasOwn.call(out.nested, key) ? out.nested[key] : undefined;
  if (!bucket) {
    bucket = [];
    defineSafeProp(out.nested, key, bucket);
  }
  pushUnique(bucket, msg, dedup);
}

function collectFlatNode(
  node: ExpandedIssueNode,
  out: FlatValidationErrors,
  opts: {
    pathFormat: 'dot' | 'bracket' | 'pointer';
    formatPath?: StructuredFormatOptions['formatPath'];
    includeReceived: boolean;
    redactPaths?: RedactPathsOption;
    capitalize: boolean;
    deduplicate: boolean;
    unionSeparator: string;
  },
): void {
  if (node.kind === 'leaf') {
    addEntry(out, formatKey(node.issue, opts), formatIssueText(node.issue, opts), opts.deduplicate);
    return;
  }

  const parentKey = formatKey(node.parent, opts);
  const leaves: Array<{ key: string | undefined; msg: string }> = [];

  for (const branch of node.branches) {
    for (const child of branch) {
      if (child.kind === 'leaf') {
        leaves.push({ key: formatKey(child.issue, opts), msg: formatIssueText(child.issue, opts) });
      } else {
        collectFlatNode(child, out, opts);
      }
    }
  }

  if (leaves.length === 0) return;

  if (leaves.every((e) => e.key === parentKey)) {
    const msgs: string[] = [];
    for (const e of leaves) pushUnique(msgs, e.msg, opts.deduplicate);
    addEntry(out, parentKey, msgs.join(opts.unionSeparator), opts.deduplicate);
    return;
  }

  for (const e of leaves) addEntry(out, e.key, e.msg, opts.deduplicate);
}

/** @internal */
export function flatFromIssues(
  issues: readonly ValiIssueLike[],
  options?: StructuredFormatOptions,
): FlatValidationErrors {
  const out: FlatValidationErrors = { root: [], nested: {} };
  if (issues.length === 0) return out;

  const opts = {
    pathFormat: options?.pathFormat ?? 'dot',
    formatPath: options?.formatPath,
    includeReceived: options?.includeReceived ?? false,
    redactPaths: options?.redactPaths,
    capitalize: options?.capitalize ?? true,
    deduplicate: options?.deduplicate ?? true,
    unionSeparator: options?.unionSeparator ?? ' or ',
  };

  const expanded = expandIssues(
    issues,
    options?.unionStrategy ?? 'smart',
    options?.maxUnionDepth ?? 5,
  );
  for (const node of expanded) collectFlatNode(node, out, opts);
  return out;
}

/** @internal */
export function fieldErrorsFromIssues(
  issues: readonly ValiIssueLike[],
  options?: StructuredFormatOptions,
): Record<string, string[]> {
  const flat = flatFromIssues(issues, options);
  if (flat.root.length > 0) {
    const rootKey = options?.rootKey ?? '_root';
    const sameKey = hasOwn.call(flat.nested, rootKey) ? flat.nested[rootKey] : undefined;
    for (const msg of sameKey ?? []) pushUnique(flat.root, msg, options?.deduplicate ?? true);
    defineSafeProp(flat.nested, rootKey, flat.root);
  }
  return flat.nested;
}

/**
 * Converts any `IssueSource` into `{ root: string[], nested: Record<string, string[]> }`.
 *
 * @example
 * ```ts
 * const { root, nested } = toFlat(result);
 * ```
 */
export function toFlat(
  input: IssueSource,
  options?: StructuredFormatOptions,
): FlatValidationErrors {
  return flatFromIssues(extractIssues(input), options);
}

/**
 * Converts any `IssueSource` into a flat `Record<string, string[]>` map.
 * Root-level issues are grouped under `options.rootKey` (default `'_root'`).
 *
 * @example
 * ```ts
 * const errors = toFieldErrors(result, { rootKey: '$form' });
 * ```
 */
export function toFieldErrors(
  input: IssueSource,
  options?: StructuredFormatOptions,
): Record<string, string[]> {
  return fieldErrorsFromIssues(extractIssues(input), options);
}

/**
 * Converts any `IssueSource` into a `Record<string, string>` map containing only
 * the first error message per field (useful for inline form validation).
 *
 * @example
 * ```ts
 * const firstErrors = toFirstFieldError(result);
 * ```
 */
export function toFirstFieldError(
  input: IssueSource,
  options?: StructuredFormatOptions,
): Record<string, string> {
  const fields = toFieldErrors(input, options);
  const result: Record<string, string> = {};
  const keys = Object.keys(fields);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (key === undefined) continue;
    const msgs = fields[key];
    if (msgs && msgs.length > 0 && msgs[0] !== undefined) {
      defineSafeProp(result, key, msgs[0]);
    }
  }
  return result;
}

/**
 * Returns all formatted error messages for a specific field path (or `[]` if none).
 * Prototype-pollution safe via `Object.prototype.hasOwnProperty`.
 *
 * @example
 * ```ts
 * const emailErrors = getFieldErrors(result, 'email');
 * const addressErrors = getFieldErrors(result, 'address', { includeNested: true });
 * ```
 */
export function getFieldErrors(
  input: IssueSource,
  path: string,
  options?: FieldLookupOptions,
): string[] {
  const fields = toFieldErrors(input, options);
  if (options?.includeNested) {
    return Object.keys(fields)
      .filter(
        (key) => key === path || (key.startsWith(path) && /[.[/]/.test(key.charAt(path.length))),
      )
      .flatMap((key) => fields[key] ?? []);
  }
  return hasOwn.call(fields, path) ? (fields[path] ?? []) : [];
}

/**
 * Returns the first formatted error message for a specific field path, or `undefined`.
 *
 * @example
 * ```ts
 * const emailError = getFieldError(result, 'email');
 * ```
 */
export function getFieldError(
  input: IssueSource,
  path: string,
  options?: FieldLookupOptions,
): string | undefined {
  return getFieldErrors(input, path, options)[0];
}

/**
 * Returns `true` when at least one validation error exists for the given field path.
 *
 * @example
 * ```ts
 * if (hasFieldError(result, 'password')) {
 *   // highlight password input
 * }
 * ```
 */
export function hasFieldError(
  input: IssueSource,
  path: string,
  options?: FieldLookupOptions,
): boolean {
  return getFieldErrors(input, path, options).length > 0;
}

function getSegmentKey(item: IssuePathItemLike): string {
  if (item.type === 'set') {
    const idx = findSetIndex(item.input, item.value);
    return idx >= 0 ? String(idx) : '*';
  }
  const key = item.key;
  if (typeof key === 'string') return key;
  if (typeof key === 'number' || typeof key === 'bigint') return String(key);
  if (typeof key === 'symbol') return Symbol.prototype.toString.call(key);
  return key !== null && typeof key === 'object' ? '<object>' : '<unknown>';
}

function addNestedEntry(
  root: Record<string, unknown>,
  path: readonly IssuePathItemLike[] | undefined,
  msg: string,
  errorsKey: string,
  deduplicate: boolean,
): void {
  let cursor = root;
  if (path) {
    for (let i = 0; i < path.length; i++) {
      const item = path[i];
      if (!item) continue;
      const seg = getSegmentKey(item);
      let next = hasOwn.call(cursor, seg) ? cursor[seg] : undefined;
      if (!next || typeof next !== 'object' || Array.isArray(next)) {
        next = {};
        defineSafeProp(cursor, seg, next);
      }
      cursor = next as Record<string, unknown>;
    }
  }

  let bucket = hasOwn.call(cursor, errorsKey) ? cursor[errorsKey] : undefined;
  if (!Array.isArray(bucket)) {
    bucket = [];
    defineSafeProp(cursor, errorsKey, bucket);
  }
  pushUnique(bucket as string[], msg, deduplicate);
}

function collectNestedNode(
  node: ExpandedIssueNode,
  root: Record<string, unknown>,
  opts: {
    errorsKey: string;
    includeReceived: boolean;
    redactPaths?: RedactPathsOption;
    capitalize: boolean;
    deduplicate: boolean;
    unionSeparator: string;
  },
): void {
  if (node.kind === 'leaf') {
    addNestedEntry(
      root,
      node.issue.path,
      formatIssueText(node.issue, opts),
      opts.errorsKey,
      opts.deduplicate,
    );
    return;
  }

  const parentDotPath = defaultFormatPath(node.parent.path, 'dot');
  const leaves: Array<{ issue: ValiIssueLike; dotPath: string | undefined; msg: string }> = [];

  for (const branch of node.branches) {
    for (const child of branch) {
      if (child.kind === 'leaf') {
        leaves.push({
          issue: child.issue,
          dotPath: defaultFormatPath(child.issue.path, 'dot'),
          msg: formatIssueText(child.issue, opts),
        });
      } else {
        collectNestedNode(child, root, opts);
      }
    }
  }

  if (leaves.length === 0) return;

  if (leaves.every((e) => e.dotPath === parentDotPath)) {
    const msgs: string[] = [];
    for (const e of leaves) pushUnique(msgs, e.msg, opts.deduplicate);
    addNestedEntry(
      root,
      node.parent.path,
      msgs.join(opts.unionSeparator),
      opts.errorsKey,
      opts.deduplicate,
    );
    return;
  }

  for (const e of leaves) {
    addNestedEntry(root, e.issue.path, e.msg, opts.errorsKey, opts.deduplicate);
  }
}

/**
 * Converts any `IssueSource` into a nested error tree mirroring the schema structure.
 * Container and leaf messages are stored under `options.errorsKey` (default `'_errors'`).
 *
 * @example
 * ```ts
 * const tree = toNestedErrors(result, { errorsKey: 'messages' });
 * ```
 */
export function toNestedErrors(
  input: IssueSource,
  options?: NestedFormatOptions,
): NestedValidationErrors {
  const root: Record<string, unknown> = {};
  const issues = extractIssues(input);
  if (issues.length === 0) return root as NestedValidationErrors;

  const opts = {
    errorsKey: options?.errorsKey ?? '_errors',
    includeReceived: options?.includeReceived ?? false,
    redactPaths: options?.redactPaths,
    capitalize: options?.capitalize ?? true,
    deduplicate: options?.deduplicate ?? true,
    unionSeparator: options?.unionSeparator ?? ' or ',
  };

  const expanded = expandIssues(
    issues,
    options?.unionStrategy ?? 'smart',
    options?.maxUnionDepth ?? 5,
  );
  for (const node of expanded) collectNestedNode(node, root, opts);
  return root as NestedValidationErrors;
}

/**
 * Produces a privacy-safe, JSON-serializable array of issue descriptors.
 * Raw `issue.input` and non-serializable `issue.requirement` are never included.
 */
export function serializeIssues(
  issues: readonly ValiIssueLike[],
  options?: Pick<
    StructuredFormatOptions,
    'pathFormat' | 'formatPath' | 'includeReceived' | 'redactPaths'
  >,
): SerializedIssue[] {
  const includeReceived = options?.includeReceived ?? false;
  const redactPaths = options?.redactPaths;
  return issues.map((issue) => {
    const dotPath = redactPaths ? defaultFormatPath(issue.path, 'dot') : undefined;
    const allowReceived = includeReceived && !shouldRedactPath(dotPath, issue, redactPaths);
    const item: {
      path: string | undefined;
      message: string;
      kind: string;
      type: string;
      expected?: string | null;
      received?: string;
    } = {
      path: formatKey(issue, options),
      message: sanitizeIssueMessage(issue, allowReceived),
      kind: issue.kind,
      type: issue.type,
    };
    if (issue.expected !== undefined) item.expected = issue.expected;
    if (allowReceived && issue.received !== undefined) item.received = issue.received;
    return item;
  });
}
