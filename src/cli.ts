import type { ValidationErrorLikeInput } from './http-types.js';
import { formatPath as defaultFormatPath } from './path.js';
import { capitalizeFirst, sanitizeIssueMessage } from './sanitize.js';
import { type ExpandedIssueNode, expandIssues } from './sub-issues.js';
import type {
  MessageBuilderOptions,
  PathFormat,
  UnionStrategy,
  ValiErrorLike,
  ValiIssueLike,
} from './types.js';

/** Options controlling terminal/CLI formatting of Valibot validation errors. */
export interface CliFormatOptions {
  /**
   * Enable ANSI color escape codes.
   * When omitted, respects `NO_COLOR`, `FORCE_COLOR`, and `process.stdout.isTTY`.
   */
  colors?: boolean;
  /** Header text printed above the issue list. Pass `null` or `''` to omit. @default 'Validation failed' */
  header?: string | null;
  /** Append `(N issues)` to the header when issues are non-empty. @default true */
  includeIssueCount?: boolean;
  /** Append dimmed `[kind/type]` metadata after each issue message. @default false */
  showMetadata?: boolean;
  /** Indentation prefix for each issue line. @default '  ' */
  indent?: string;
  /** Bullet symbol prefixed to each issue line. @default '•' */
  bullet?: string;
  /** Path notation style when no custom `formatPath` hook is provided. @default 'dot' */
  pathFormat?: PathFormat;
  /** Custom path formatter overriding `pathFormat`. */
  formatPath?: MessageBuilderOptions['formatPath'];
  /** Whether raw received literal input values may appear. @default false */
  includeReceived?: boolean;
  /** Capitalize the first ASCII lowercase letter of each message. @default true */
  capitalize?: boolean;
  /** Collapse identical formatted lines (preserving first occurrence order). @default true */
  deduplicate?: boolean;
  /** Maximum number of issue lines to print. @default 99 */
  maxIssues?: number;
  /** Append an overflow line when `maxIssues` truncates issues. @default true */
  showOverflowCount?: boolean | ((overflowCount: number) => string);
  /** How nested `issue.issues` (union / variant / intersect) are expanded. @default 'smart' */
  unionStrategy?: UnionStrategy;
  /** Max recursion depth when expanding nested `issue.issues`. @default 5 */
  maxUnionDepth?: number;
  /** Separator between collapsed union branch messages. @default ' or ' */
  unionSeparator?: string;
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: intentional ANSI escape sequence matcher
const ANSI_SGR_RE = /\u001b\[[0-9;]*m/g;

/** Removes ANSI SGR color/style escape sequences from a string. */
export function stripAnsi(text: string): string {
  return text.replace(ANSI_SGR_RE, '');
}

function shouldUseColors(explicit?: boolean): boolean {
  if (explicit !== undefined) return explicit;
  const proc = (
    globalThis as {
      process?: {
        env?: Record<string, string | undefined>;
        stdout?: { isTTY?: boolean };
      };
    }
  ).process;
  const env = proc?.env;
  if (env) {
    if (env.NO_COLOR !== undefined && env.NO_COLOR !== '') return false;
    if (env.FORCE_COLOR !== undefined && env.FORCE_COLOR !== '0') return true;
  }
  return Boolean(proc?.stdout?.isTTY);
}

function extractIssues(
  input: ValidationErrorLikeInput | ValiErrorLike | readonly ValiIssueLike[],
): readonly ValiIssueLike[] {
  if (Array.isArray(input)) return input;
  if ('details' in input && Array.isArray(input.details)) return input.details;
  return (input as ValiErrorLike).issues;
}

interface CliLine {
  plain: string;
  styled: string;
}

function style(text: string, code: string, enabled: boolean): string {
  return enabled ? `\u001b[${code}m${text}\u001b[0m` : text;
}

function formatLeafLine(
  issue: ValiIssueLike,
  opts: {
    colors: boolean;
    indent: string;
    bullet: string;
    pathFormat: PathFormat;
    formatPath?: MessageBuilderOptions['formatPath'];
    includeReceived: boolean;
    capitalize: boolean;
    showMetadata: boolean;
  },
): CliLine {
  const raw = sanitizeIssueMessage(issue, opts.includeReceived);
  const message = opts.capitalize ? capitalizeFirst(raw) : raw;
  const path =
    issue.path && issue.path.length > 0
      ? opts.formatPath
        ? opts.formatPath(issue.path, issue)
        : defaultFormatPath(issue.path, opts.pathFormat)
      : undefined;

  const meta = opts.showMetadata ? ` [${issue.kind}/${issue.type}]` : '';
  const pathPrefixPlain = path ? `${path}: ` : '';
  const plain = `${opts.indent}${opts.bullet} ${pathPrefixPlain}${message}${meta}`;

  if (!opts.colors) {
    return { plain, styled: plain };
  }

  const styledBullet = style(opts.bullet, '31', true);
  const styledPath = path ? `${style(path, '36', true)}: ` : '';
  const styledMeta = opts.showMetadata ? style(meta, '2', true) : '';
  return {
    plain,
    styled: `${opts.indent}${styledBullet} ${styledPath}${message}${styledMeta}`,
  };
}

function formatNode(
  node: ExpandedIssueNode,
  opts: {
    colors: boolean;
    indent: string;
    bullet: string;
    pathFormat: PathFormat;
    formatPath?: MessageBuilderOptions['formatPath'];
    includeReceived: boolean;
    capitalize: boolean;
    showMetadata: boolean;
    deduplicate: boolean;
    unionSeparator: string;
  },
): CliLine {
  if (node.kind === 'leaf') {
    return formatLeafLine(node.issue, opts);
  }

  const branchPlainParts: string[] = [];
  const branchStyledParts: string[] = [];
  const seen = opts.deduplicate ? new Set<string>() : undefined;

  for (const branch of node.branches) {
    const plainPieces: string[] = [];
    const styledPieces: string[] = [];
    for (const child of branch) {
      const rendered = formatNode(child, { ...opts, indent: '', bullet: '' });
      plainPieces.push(rendered.plain.trimStart());
      styledPieces.push(rendered.styled.trimStart());
    }
    const plainJoined = plainPieces.join(', ');
    if (!plainJoined) continue;
    if (seen) {
      if (seen.has(plainJoined)) continue;
      seen.add(plainJoined);
    }
    branchPlainParts.push(plainJoined);
    branchStyledParts.push(styledPieces.join(', '));
  }

  if (branchPlainParts.length === 0) {
    return formatLeafLine(node.parent, opts);
  }

  const plain = `${opts.indent}${opts.bullet} ${branchPlainParts.join(opts.unionSeparator)}`;
  if (!opts.colors) {
    return { plain, styled: plain };
  }
  return {
    plain,
    styled: `${opts.indent}${style(opts.bullet, '31', true)} ${branchStyledParts.join(opts.unionSeparator)}`,
  };
}

/**
 * Formats a `ValidationError`, `ValiError`, or raw Valibot `issues` array into
 * a human-friendly, optionally ANSI-colored multi-line string for CLI/terminal output.
 */
export function formatCliError(
  input: ValidationErrorLikeInput | ValiErrorLike | readonly ValiIssueLike[],
  options?: CliFormatOptions,
): string {
  const issues = extractIssues(input);
  const colors = shouldUseColors(options?.colors);
  const headerText = options?.header !== undefined ? options.header : 'Validation failed';
  const includeIssueCount = options?.includeIssueCount ?? true;
  const indent = options?.indent ?? '  ';
  const bullet = options?.bullet ?? '•';
  const pathFormat = options?.pathFormat ?? 'dot';
  const includeReceived = options?.includeReceived ?? false;
  const capitalize = options?.capitalize ?? true;
  const deduplicate = options?.deduplicate ?? true;
  const showMetadata = options?.showMetadata ?? false;
  const maxIssues = options?.maxIssues ?? 99;
  const showOverflowCount = options?.showOverflowCount ?? true;
  const unionStrategy = options?.unionStrategy ?? 'smart';
  const maxUnionDepth = options?.maxUnionDepth ?? 5;
  const unionSeparator = options?.unionSeparator ?? ' or ';

  const expanded = expandIssues(issues, unionStrategy, maxUnionDepth);
  const items: CliLine[] = [];
  const seen = deduplicate ? new Set<string>() : undefined;
  const nodeOpts = {
    colors,
    indent,
    bullet,
    pathFormat,
    formatPath: options?.formatPath,
    includeReceived,
    capitalize,
    showMetadata,
    deduplicate,
    unionSeparator,
  };

  for (const node of expanded) {
    const line = formatNode(node, nodeOpts);
    if (seen) {
      if (seen.has(line.plain)) continue;
      seen.add(line.plain);
    }
    items.push(line);
  }

  const lines: string[] = [];
  if (headerText && headerText.length > 0) {
    const countSuffix =
      includeIssueCount && items.length > 0
        ? ` (${items.length} ${items.length === 1 ? 'issue' : 'issues'})`
        : '';
    const rawHeader = `✖ ${headerText}${countSuffix}`;
    lines.push(style(rawHeader, '1;31', colors));
  }

  if (items.length === 0) {
    return lines.join('\n');
  }

  const limit = Number.isFinite(maxIssues) ? Math.max(0, Math.floor(maxIssues)) : items.length;
  const visible = items.slice(0, limit);
  const overflow = items.length - visible.length;

  for (const item of visible) {
    lines.push(item.styled);
  }

  if (overflow > 0 && showOverflowCount) {
    const summary =
      typeof showOverflowCount === 'function'
        ? showOverflowCount(overflow)
        : `...and ${overflow} more ${overflow === 1 ? 'issue' : 'issues'}`;
    lines.push(style(`${indent}${summary}`, '2', colors));
  }

  return lines.join('\n');
}
