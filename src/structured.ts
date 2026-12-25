import { formatIssuesToArray } from './message-builder.js';
import { formatPath as defaultFormatPath } from './path.js';
import { capitalizeFirst, sanitizeIssueMessage } from './sanitize.js';
import { type ExpandedIssueNode, expandIssues } from './sub-issues.js';
import type {
  FlatValidationErrors,
  MessageBuilderOptions,
  SerializedIssue,
  StructuredFormatOptions,
  ValiIssueLike,
} from './types.js';

/**
 * Converts an array of Valibot issues into an array of formatted strings (without prefix).
 */
export function toArray(
  issues: readonly ValiIssueLike[],
  options?: MessageBuilderOptions,
): string[] {
  return formatIssuesToArray(issues, options);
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
  let bucket = out.nested[key];
  if (!bucket) {
    bucket = [];
    out.nested[key] = bucket;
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
    capitalize: boolean;
    deduplicate: boolean;
    unionSeparator: string;
  },
): void {
  const formatMsg = (issue: ValiIssueLike): string => {
    const raw = sanitizeIssueMessage(issue, opts.includeReceived);
    return opts.capitalize ? capitalizeFirst(raw) : raw;
  };

  if (node.kind === 'leaf') {
    addEntry(out, formatKey(node.issue, opts), formatMsg(node.issue), opts.deduplicate);
    return;
  }

  const parentKey = formatKey(node.parent, opts);
  const leaves: Array<{ key: string | undefined; msg: string }> = [];

  for (const branch of node.branches) {
    for (const child of branch) {
      if (child.kind === 'leaf') {
        leaves.push({ key: formatKey(child.issue, opts), msg: formatMsg(child.issue) });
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

/**
 * Converts Valibot issues into `{ root: string[], nested: Record<string, string[]> }`.
 */
export function toFlat(
  issues: readonly ValiIssueLike[],
  options?: StructuredFormatOptions,
): FlatValidationErrors {
  const out: FlatValidationErrors = { root: [], nested: {} };
  if (issues.length === 0) return out;

  const opts = {
    pathFormat: options?.pathFormat ?? 'dot',
    formatPath: options?.formatPath,
    includeReceived: options?.includeReceived ?? false,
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

/**
 * Converts Valibot issues into a flat `Record<string, string[]>` map.
 * Root-level issues are grouped under `options.rootKey` (default `'_root'`).
 */
export function toFieldErrors(
  issues: readonly ValiIssueLike[],
  options?: StructuredFormatOptions,
): Record<string, string[]> {
  const flat = toFlat(issues, options);
  const result: Record<string, string[]> = {};
  if (flat.root.length > 0) result[options?.rootKey ?? '_root'] = flat.root;
  return Object.assign(result, flat.nested);
}

/**
 * Produces a privacy-safe, JSON-serializable array of issue descriptors.
 * Raw `issue.input` and non-serializable `issue.requirement` are never included.
 */
export function serializeIssues(
  issues: readonly ValiIssueLike[],
  options?: Pick<StructuredFormatOptions, 'pathFormat' | 'formatPath' | 'includeReceived'>,
): SerializedIssue[] {
  const includeReceived = options?.includeReceived ?? false;
  return issues.map((issue) => {
    const item: {
      path: string | undefined;
      message: string;
      kind: string;
      type: string;
      expected?: string | null;
      received?: string;
    } = {
      path: formatKey(issue, options),
      message: sanitizeIssueMessage(issue, includeReceived),
      kind: issue.kind,
      type: issue.type,
    };
    if (issue.expected !== undefined) item.expected = issue.expected;
    if (includeReceived && issue.received !== undefined) item.received = issue.received;
    return item;
  });
}
