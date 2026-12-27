import { formatPath as defaultFormatPath } from './path.js';
import { capitalizeFirst, resolveIssueMessage, stripTrailingPeriod } from './sanitize.js';
import { type ExpandedIssueNode, expandIssues } from './sub-issues.js';
import type {
  MessageBuilder,
  MessageBuilderOptions,
  ResolvedMessageBuilderOptions,
  ValiIssueLike,
} from './types.js';

/** Default configuration applied by `createMessageBuilder`. */
export const DEFAULT_MESSAGE_BUILDER_OPTIONS: ResolvedMessageBuilderOptions = {
  prefix: 'Validation error',
  prefixSeparator: ': ',
  issueSeparator: '; ',
  unionSeparator: ' or ',
  maxIssuesInMessage: 99,
  showOverflowCount: true,
  includePath: true,
  pathFormat: 'dot',
  pathSeparator: ' at ',
  capitalize: true,
  deduplicate: true,
  includeReceived: false,
  unionStrategy: 'smart',
  maxUnionDepth: 5,
};

function resolveOptions(options?: MessageBuilderOptions): ResolvedMessageBuilderOptions {
  if (!options) return DEFAULT_MESSAGE_BUILDER_OPTIONS;
  const resolved: Record<string, unknown> = { ...DEFAULT_MESSAGE_BUILDER_OPTIONS };
  for (const key of Object.keys(options)) {
    const val = (options as Record<string, unknown>)[key];
    if (val !== undefined) resolved[key] = val;
  }
  return resolved as unknown as ResolvedMessageBuilderOptions;
}

function resolvePathString(
  issue: ValiIssueLike,
  opts: ResolvedMessageBuilderOptions,
): string | undefined {
  if (!opts.includePath || !issue.path || issue.path.length === 0) {
    return undefined;
  }
  const formatted = opts.formatPath
    ? opts.formatPath(issue.path, issue)
    : defaultFormatPath(issue.path, opts.pathFormat);
  return formatted && formatted.length > 0 ? formatted : undefined;
}

function formatSingleLeaf(issue: ValiIssueLike, opts: ResolvedMessageBuilderOptions): string {
  const sanitized = resolveIssueMessage(issue, opts.includeReceived, opts.redactPaths);
  const formattedPath = resolvePathString(issue, opts);

  if (opts.formatIssue) {
    return opts.formatIssue(issue, {
      formattedPath,
      sanitizedMessage: sanitized,
      options: opts,
    });
  }

  let msg = opts.capitalize ? capitalizeFirst(sanitized) : sanitized;
  if (formattedPath) {
    msg = stripTrailingPeriod(msg);
    const useQuotes = !opts.formatPath && opts.pathFormat === 'dot';
    const pathSegment = useQuotes ? `"${formattedPath}"` : formattedPath;
    return `${msg}${opts.pathSeparator}${pathSegment}`;
  }

  return msg;
}

function formatExpandedNode(node: ExpandedIssueNode, opts: ResolvedMessageBuilderOptions): string {
  if (node.kind === 'leaf') {
    return formatSingleLeaf(node.issue, opts);
  }

  const branchMessages: string[] = [];
  const seenBranches = opts.deduplicate ? new Set<string>() : undefined;

  for (let i = 0; i < node.branches.length; i++) {
    const branch = node.branches[i];
    if (!branch || branch.length === 0) continue;

    const parts: string[] = [];
    for (let j = 0; j < branch.length; j++) {
      const childNode = branch[j];
      if (!childNode) continue;
      parts.push(formatExpandedNode(childNode, opts));
    }

    const joined = parts.join(', ');
    if (joined.length === 0) continue;
    if (seenBranches) {
      if (seenBranches.has(joined)) continue;
      seenBranches.add(joined);
    }
    branchMessages.push(joined);
  }

  if (branchMessages.length === 0) {
    return formatSingleLeaf(node.parent, opts);
  }

  return branchMessages.join(opts.unionSeparator);
}

/** Formats an array of Valibot issues into deduplicated per-issue strings (no prefix/truncation). */
export function formatIssuesToArray(
  issues: readonly ValiIssueLike[],
  options?: MessageBuilderOptions,
): string[] {
  if (issues.length === 0) return [];
  const opts = resolveOptions(options);
  const expanded = expandIssues(issues, opts.unionStrategy, opts.maxUnionDepth);
  const formatted: string[] = [];
  const seen = opts.deduplicate ? new Set<string>() : undefined;

  for (let i = 0; i < expanded.length; i++) {
    const node = expanded[i];
    if (!node) continue;
    const msg = formatExpandedNode(node, opts);
    if (seen) {
      if (seen.has(msg)) continue;
      seen.add(msg);
    }
    formatted.push(msg);
  }

  return formatted;
}

/**
 * Creates a reusable `(issues) => string` formatter implementing the 6-stage
 * deterministic formatting pipeline.
 *
 * @example
 * ```ts
 * const format = createMessageBuilder({ prefix: 'API', pathFormat: 'pointer' });
 * const message = format(result.issues);
 * ```
 */
export function createMessageBuilder(options?: MessageBuilderOptions): MessageBuilder {
  const opts = resolveOptions(options);

  return (issues: readonly ValiIssueLike[]): string => {
    const items = formatIssuesToArray(issues, opts);
    const limit = Number.isFinite(opts.maxIssuesInMessage)
      ? Math.max(0, Math.floor(opts.maxIssuesInMessage))
      : items.length;
    const visible = items.slice(0, limit);
    const overflow = items.length - visible.length;

    if (overflow > 0 && opts.showOverflowCount) {
      const summary =
        typeof opts.showOverflowCount === 'function'
          ? opts.showOverflowCount(overflow)
          : `...and ${overflow} more ${overflow === 1 ? 'issue' : 'issues'}`;
      visible.push(summary);
    }

    const body = visible.join(opts.issueSeparator);
    const prefix = opts.prefix;
    if (prefix && prefix.length > 0) {
      return body.length > 0 ? `${prefix}${opts.prefixSeparator}${body}` : prefix;
    }
    return body;
  };
}
