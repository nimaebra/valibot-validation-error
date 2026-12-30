import { extractIssues } from './input.js';
import { formatPath as defaultFormatPath } from './path.js';
import { capitalizeFirst, sanitizeIssueMessage, shouldRedactPath } from './sanitize.js';
import { type ExpandedIssueNode, expandIssues } from './sub-issues.js';
import type {
  IssueSource,
  MessageBuilderOptions,
  PathFormat,
  RedactPathsOption,
  UnionStrategy,
  ValiIssueLike,
} from './types.js';

/** Structural subset of `LocalePreset` accepted by `CliFormatOptions.locale` without coupling `./cli` to `./i18n`. */
export type CliLocalePreset = Pick<
  MessageBuilderOptions,
  'prefix' | 'unionSeparator' | 'capitalize' | 'showOverflowCount'
>;

/** Options controlling terminal/CLI formatting of Valibot validation errors. */
export interface CliFormatOptions {
  /**
   * Optional locale preset (e.g. from `valibot-validation-error/i18n`).
   * Supplies defaults for `header` (from `prefix`), `unionSeparator`, `capitalize`, and `showOverflowCount`.
   */
  locale?: CliLocalePreset;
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
  /** Group multiple issues sharing the same path under one field heading. @default false */
  groupByPath?: boolean;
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
  /**
   * Paths whose received literal input values must always be redacted, even when
   * `includeReceived` is `true`.
   */
  redactPaths?: RedactPathsOption;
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

/** Reusable CLI error formatter bound to shared default options. */
export interface CliErrorFormatter {
  /** Formats any `IssueSource` into a terminal-ready string (returns `''` for successful `SafeParseResult`). */
  formatCliError(input: IssueSource, overrides?: CliFormatOptions): string;
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: intentional ANSI escape sequence matcher
const ANSI_SGR_RE = /\u001b\[[0-9;]*m/g;

/**
 * Removes ANSI SGR color/style escape sequences from a string.
 *
 * @example
 * ```ts
 * import { formatCliError, stripAnsi } from 'valibot-validation-error/cli';
 * const plain = stripAnsi(formatCliError(result, { colors: true }));
 * ```
 */
export function stripAnsi(text: string): string {
  return text.replace(ANSI_SGR_RE, '');
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: matches control characters on purpose
const CONTROL_RE = /[\u0000-\u001f\u007f-\u009f]/g;

/** Makes control characters from user input visible so they cannot drive the terminal. */
function escapeControl(text: string): string {
  return text.replace(
    CONTROL_RE,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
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

interface CliLine {
  plain: string;
  styled: string;
  path?: string;
  messagePlain?: string;
  messageStyled?: string;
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
    redactPaths?: RedactPathsOption;
    capitalize: boolean;
    showMetadata: boolean;
  },
): CliLine {
  const dotPath = opts.redactPaths ? defaultFormatPath(issue.path, 'dot') : undefined;
  const allowReceived = opts.includeReceived && !shouldRedactPath(dotPath, issue, opts.redactPaths);
  let raw = sanitizeIssueMessage(issue, allowReceived);
  const received = issue.received ?? '';
  const safeReceived = escapeControl(received);
  if (safeReceived !== received) raw = raw.replaceAll(received, () => safeReceived);
  const message = opts.capitalize ? capitalizeFirst(raw) : raw;
  const path =
    issue.path && issue.path.length > 0
      ? opts.formatPath
        ? opts.formatPath(issue.path, issue)
        : escapeControl(defaultFormatPath(issue.path, opts.pathFormat) ?? '')
      : undefined;

  const meta = opts.showMetadata ? ` [${issue.kind}/${issue.type}]` : '';
  const pathPrefixPlain = path ? `${path}: ` : '';
  const messagePlain = `${message}${meta}`;
  const plain = `${opts.indent}${opts.bullet} ${pathPrefixPlain}${messagePlain}`;

  if (!opts.colors) {
    return { plain, styled: plain, path, messagePlain, messageStyled: messagePlain };
  }

  const styledBullet = style(opts.bullet, '31', true);
  const styledPath = path ? `${style(path, '36', true)}: ` : '';
  const styledMeta = opts.showMetadata ? style(meta, '2', true) : '';
  const messageStyled = `${message}${styledMeta}`;
  return {
    plain,
    styled: `${opts.indent}${styledBullet} ${styledPath}${messageStyled}`,
    path,
    messagePlain,
    messageStyled,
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
    redactPaths?: RedactPathsOption;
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

function renderGroupedLines(
  visible: readonly CliLine[],
  indent: string,
  bullet: string,
  colors: boolean,
): string[] {
  const groups = new Map<string, CliLine[]>();
  const items: Array<{ kind: 'group'; path: string } | { kind: 'single'; line: CliLine }> = [];

  for (const line of visible) {
    if (line.path && line.messageStyled !== undefined) {
      let bucket = groups.get(line.path);
      if (!bucket) {
        bucket = [];
        groups.set(line.path, bucket);
        items.push({ kind: 'group', path: line.path });
      }
      bucket.push(line);
    } else {
      items.push({ kind: 'single', line });
    }
  }

  const out: string[] = [];
  for (const item of items) {
    if (item.kind === 'single') {
      out.push(item.line.styled);
      continue;
    }
    const bucket = groups.get(item.path);
    const first = bucket?.[0];
    if (!bucket || !first) continue;
    if (bucket.length === 1) {
      out.push(first.styled);
      continue;
    }
    const styledBullet = style(bullet, '31', colors);
    const styledPath = style(item.path, '36', colors);
    out.push(`${indent}${styledBullet} ${styledPath}`);
    for (const entry of bucket) {
      out.push(`${indent}  - ${entry.messageStyled ?? entry.plain.trimStart()}`);
    }
  }

  return out;
}

/**
 * Formats a `ValidationError`, `ValiError`, `SafeParseResult`, or raw Valibot `issues` array into
 * a human-friendly, optionally ANSI-colored multi-line string for CLI/terminal output.
 * Returns an empty string when passed a successful `SafeParseResult`.
 *
 * @example
 * ```ts
 * import { formatCliError } from 'valibot-validation-error/cli';
 * console.error(formatCliError(result, { groupByPath: true, showMetadata: true }));
 * ```
 */
export function formatCliError(input: IssueSource, options?: CliFormatOptions): string {
  if (!Array.isArray(input) && 'success' in input && input.success) {
    return '';
  }
  const issues = extractIssues(input);
  const locale = options?.locale;

  const colors = shouldUseColors(options?.colors);
  const headerText =
    options?.header !== undefined
      ? options.header
      : locale?.prefix !== undefined
        ? locale.prefix
        : 'Validation failed';
  const includeIssueCount = options?.includeIssueCount ?? true;
  const indent = options?.indent ?? '  ';
  const bullet = options?.bullet ?? '•';
  const pathFormat = options?.pathFormat ?? 'dot';
  const includeReceived = options?.includeReceived ?? false;
  const redactPaths = options?.redactPaths;
  const capitalize = options?.capitalize ?? locale?.capitalize ?? true;
  const deduplicate = options?.deduplicate ?? true;
  const showMetadata = options?.showMetadata ?? false;
  const groupByPath = options?.groupByPath ?? false;
  const maxIssues = options?.maxIssues ?? 99;
  const showOverflowCount = options?.showOverflowCount ?? locale?.showOverflowCount ?? true;
  const unionStrategy = options?.unionStrategy ?? 'smart';
  const maxUnionDepth = options?.maxUnionDepth ?? 5;
  const unionSeparator = options?.unionSeparator ?? locale?.unionSeparator ?? ' or ';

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
    redactPaths,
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

  if (groupByPath) {
    for (const rendered of renderGroupedLines(visible, indent, bullet, colors)) {
      lines.push(rendered);
    }
  } else {
    for (const item of visible) {
      lines.push(item.styled);
    }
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

/**
 * Creates a reusable CLI error formatter pre-configured with shared defaults.
 *
 * @example
 * ```ts
 * import { createCliFormatter } from 'valibot-validation-error/cli';
 * import { de } from 'valibot-validation-error/i18n';
 * const cli = createCliFormatter({ locale: de, groupByPath: true });
 * console.error(cli.formatCliError(result));
 * ```
 */
export function createCliFormatter(defaultOptions: CliFormatOptions = {}): CliErrorFormatter {
  return {
    formatCliError(input, overrides) {
      const merged = overrides ? { ...defaultOptions, ...overrides } : defaultOptions;
      return formatCliError(input, merged);
    },
  };
}
