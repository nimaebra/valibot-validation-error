/** Structural subset of Valibot v1's `IssuePathItem`. */
export interface IssuePathItemLike {
  readonly type: 'object' | 'array' | 'map' | 'set' | 'unknown' | (string & {});
  readonly origin: 'key' | 'value';
  readonly input: unknown;
  readonly key: unknown;
  readonly value: unknown;
}

/** Structural subset of Valibot v1's `BaseIssue<unknown>`. */
export interface ValiIssueLike {
  readonly kind: 'schema' | 'validation' | 'transformation' | (string & {});
  readonly type: string;
  readonly input: unknown;
  readonly expected: string | null;
  readonly received: string;
  readonly message: string;
  readonly requirement?: unknown;
  readonly path?: readonly IssuePathItemLike[] | undefined;
  readonly issues?: readonly ValiIssueLike[] | undefined;
  readonly lang?: string | undefined;
  readonly abortEarly?: boolean | undefined;
  readonly abortPipeEarly?: boolean | undefined;
}

/** Structural subset of Valibot v1's `ValiError`. */
export interface ValiErrorLike<TIssue extends ValiIssueLike = ValiIssueLike> extends Error {
  readonly name: string;
  readonly issues: readonly [TIssue, ...TIssue[]] | readonly TIssue[];
}

/** Structural subset of Valibot v1's `SafeParseResult`. */
export type SafeParseResultLike<TIssue extends ValiIssueLike = ValiIssueLike> =
  | { readonly success: true; readonly output?: unknown; readonly issues?: undefined }
  | {
      readonly success: false;
      readonly issues: readonly [TIssue, ...TIssue[]] | readonly TIssue[];
    };

/** Minimal structural shape accepting `ValidationError` across package versions. */
export interface ValidationErrorLikeInput<TIssue extends ValiIssueLike = ValiIssueLike> {
  readonly details: readonly TIssue[];
}

/**
 * Accepted validation error source across structured, HTTP, CLI, and merge helpers:
 * a `ValidationError`, `ValiError`, `SafeParseResult`, or raw Valibot issues array.
 */
export type IssueSource<TIssue extends ValiIssueLike = ValiIssueLike> =
  | ValidationErrorLikeInput<TIssue>
  | ValiErrorLike<TIssue>
  | SafeParseResultLike<TIssue>
  | readonly TIssue[];

/**
 * Sources accepted by `mergeValidationErrors`.
 * Pass an array to concatenate issues, or a record to prefix each source's issues with its key.
 */
export type MergeErrorSources<TIssue extends ValiIssueLike = ValiIssueLike> =
  | readonly (IssueSource<TIssue> | null | undefined)[]
  | Readonly<Record<string, IssueSource<TIssue> | null | undefined>>;

/** Controls selective redaction of sensitive paths even when `includeReceived` is `true`. */
export type RedactPathsOption =
  readonly (string | RegExp)[] | ((path: string | undefined, issue: ValiIssueLike) => boolean);

/** Path formatting style used when no custom `formatPath` hook is provided. */
export type PathFormat = 'dot' | 'bracket' | 'pointer';

/** Strategy for expanding nested `issue.issues` (union / variant / intersect). */
export type UnionStrategy = 'smart' | 'parent' | 'flatten';

/** Resolved, non-optional options passed to custom `formatIssue` hooks. */
export interface ResolvedMessageBuilderOptions {
  readonly prefix: string | null;
  readonly prefixSeparator: string;
  readonly issueSeparator: string;
  readonly unionSeparator: string;
  readonly maxIssuesInMessage: number;
  readonly showOverflowCount: boolean | ((overflowCount: number) => string);
  readonly includePath: boolean;
  readonly pathFormat: PathFormat;
  readonly pathSeparator: string;
  readonly formatPath?: (
    path: readonly IssuePathItemLike[],
    issue: ValiIssueLike,
  ) => string | undefined;
  readonly capitalize: boolean;
  readonly deduplicate: boolean;
  readonly includeReceived: boolean;
  readonly redactPaths?: RedactPathsOption;
  readonly unionStrategy: UnionStrategy;
  readonly maxUnionDepth: number;
  readonly formatIssue?: (issue: ValiIssueLike, context: IssueFormatContext) => string;
}

/** Context supplied to the optional `formatIssue` hook. */
export interface IssueFormatContext {
  readonly formattedPath: string | undefined;
  readonly sanitizedMessage: string;
  readonly options: ResolvedMessageBuilderOptions;
}

/** Options controlling how Valibot issues are formatted into human-readable messages. */
export interface MessageBuilderOptions {
  /** Text prepended to the formatted message. Pass `null` or `''` to omit. @default 'Validation error' */
  prefix?: string | null;
  /** Separator between `prefix` and the formatted issues. @default ': ' */
  prefixSeparator?: string;
  /** Separator between top-level formatted issues. @default '; ' */
  issueSeparator?: string;
  /** Separator between collapsed union branch issues. @default ' or ' */
  unionSeparator?: string;
  /** Maximum number of issues included in `message`. @default 99 */
  maxIssuesInMessage?: number;
  /**
   * Appends a summary when `maxIssuesInMessage` truncates issues.
   * Pass `false` to disable, or a function to localize/customize.
   * @default true (`...and N more issue(s)`)
   */
  showOverflowCount?: boolean | ((overflowCount: number) => string);
  /** Whether to append formatted paths to issue messages. @default true */
  includePath?: boolean;
  /** Path notation style when `formatPath` is not provided. @default 'dot' */
  pathFormat?: PathFormat;
  /** Separator before the path segment. @default ' at ' */
  pathSeparator?: string;
  /** Custom path formatter; overrides `pathFormat`. Return `undefined` or `''` to omit path. */
  formatPath?: (path: readonly IssuePathItemLike[], issue: ValiIssueLike) => string | undefined;
  /** Capitalize the first ASCII letter of each formatted issue (respects custom/non-ASCII starts). @default true */
  capitalize?: boolean;
  /** Collapse identical formatted issue strings (preserves first occurrence order). @default true */
  deduplicate?: boolean;
  /**
   * Whether raw received literal input values from Valibot default messages may appear.
   * Defaults to `false` to prevent leaking passwords, tokens, or PII.
   * @default false
   */
  includeReceived?: boolean;
  /**
   * Paths whose received literal input values must always be redacted, even when
   * `includeReceived` is `true`. Accepts exact strings, `*`/`[*]`/`**` wildcards,
   * `RegExp` patterns, or a predicate `(path, issue) => boolean`.
   */
  redactPaths?: RedactPathsOption;
  /** How nested `issue.issues` (union / variant / intersect) are expanded. @default 'smart' */
  unionStrategy?: UnionStrategy;
  /** Max recursion depth when expanding nested `issue.issues`. @default 5 */
  maxUnionDepth?: number;
  /** Optional per-issue formatting override. */
  formatIssue?: (issue: ValiIssueLike, context: IssueFormatContext) => string;
}

/** Function converting an array of Valibot issues into a single formatted string. */
export type MessageBuilder = (issues: readonly ValiIssueLike[]) => string;

/** Options accepted by conversion helpers (`fromValiError`, `fromValiIssue`, `fromIssues`, `fromResult`). */
export type FormattingOptions =
  | MessageBuilderOptions
  | {
      /** Completely replace default message construction. */
      messageBuilder: MessageBuilder;
    };

/** Options accepted by `fromError` and `toValidationError`. */
export interface FromErrorOptions extends MessageBuilderOptions {
  /** Custom message builder override (takes precedence over individual formatting options). */
  messageBuilder?: MessageBuilder;
  /** Message used when `fromError` receives an unrecognized non-Error value. @default 'Unknown validation error' */
  fallbackMessage?: string;
  /** Default key used for root-level errors in `toFieldErrors()` / `toFirstFieldError()` / field lookups. @default '_root' */
  rootKey?: string;
  /** Default property name storing error messages at each node in `toNestedErrors()`. @default '_errors' */
  errorsKey?: string;
}

/** Options passed to the `ValidationError` constructor. */
export interface ValidationErrorOptions<TIssue extends ValiIssueLike = ValiIssueLike> {
  /** Original Valibot issues array preserved intact for logging/debugging. */
  details?: readonly TIssue[];
  /** Original error attached via standard JS `Error` `cause`. */
  cause?: unknown;
}

/** Privacy-safe serialized representation of a single issue returned by `toJSON()`. */
export interface SerializedIssue {
  readonly path: string | undefined;
  readonly message: string;
  readonly kind: string;
  readonly type: string;
  readonly expected?: string | null;
  readonly received?: string;
}

/** Privacy-safe JSON representation of a `ValidationError`. */
export interface ValidationErrorJSON {
  readonly name: 'ValibotValidationError';
  readonly message: string;
  readonly details: readonly SerializedIssue[];
}

/** Structured output separating root-level errors from path-keyed nested errors. */
export interface FlatValidationErrors {
  readonly root: string[];
  readonly nested: Record<string, string[]>;
}

/** Options for structured output helpers (`toFlat`, `toFieldErrors`, `toFirstFieldError`, `toJSON`). */
export interface StructuredFormatOptions {
  /** Path notation for keys in `toFlat` / `toFieldErrors` / `toJSON`. @default 'dot' */
  pathFormat?: PathFormat;
  /** Custom path formatter. */
  formatPath?: (path: readonly IssuePathItemLike[], issue: ValiIssueLike) => string | undefined;
  /** Whether raw received literal input values may appear in formatted messages. @default false */
  includeReceived?: boolean;
  /**
   * Paths whose received literal input values must always be redacted, even when
   * `includeReceived` is `true`.
   */
  redactPaths?: RedactPathsOption;
  /** Capitalize the first ASCII letter of each formatted message. @default true */
  capitalize?: boolean;
  /** Collapse duplicate messages per key. @default true */
  deduplicate?: boolean;
  /** How nested `issue.issues` (union / variant / intersect) are expanded. @default 'smart' */
  unionStrategy?: UnionStrategy;
  /** Max recursion depth when expanding nested `issue.issues`. @default 5 */
  maxUnionDepth?: number;
  /** Separator between collapsed union branch messages. @default ' or ' */
  unionSeparator?: string;
  /** Key used for root-level errors in `toFieldErrors()` / `toFirstFieldError()`. @default '_root' */
  rootKey?: string;
}

/** Options accepted by `getFieldErrors`, `getFieldError`, and `hasFieldError`. */
export interface FieldLookupOptions extends StructuredFormatOptions {
  /**
   * Also match errors below the path, so `'address'` covers `address.zip` and `address[0]`.
   * @default false
   */
  includeNested?: boolean;
}

/** Nested error tree matching schema structure, with container errors stored under `errorsKey` (default `'_errors'`). */
export interface NestedValidationErrors {
  readonly _errors?: string[];
  readonly [key: string]: NestedValidationErrors | string[] | undefined;
}

/** Options accepted by `toNestedErrors`. */
export interface NestedFormatOptions extends StructuredFormatOptions {
  /** Property name storing error messages at each node. @default '_errors' */
  errorsKey?: string;
}
