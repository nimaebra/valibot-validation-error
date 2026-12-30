import {
  assertValid,
  fromError,
  fromIssues,
  fromResult,
  fromValiError,
  fromValiIssue,
  mergeValidationErrors,
  unwrapResult,
} from './converters.js';
import type { ValidationError } from './error.js';
import { createMessageBuilder } from './message-builder.js';
import {
  getFieldError,
  getFieldErrors,
  hasFieldError,
  toArray,
  toFieldErrors,
  toFirstFieldError,
  toFlat,
  toNestedErrors,
} from './structured.js';
import type {
  FieldLookupOptions,
  FlatValidationErrors,
  FormattingOptions,
  FromErrorOptions,
  IssueSource,
  MergeErrorSources,
  MessageBuilderOptions,
  NestedFormatOptions,
  NestedValidationErrors,
  SafeParseResultLike,
  StructuredFormatOptions,
  ValiErrorLike,
  ValiIssueLike,
} from './types.js';

/** Reusable formatter bound to a shared set of default options. */
export interface ValidationErrorFormatter {
  /** Safely converts an `unknown` caught value into a `ValidationError`. */
  fromError(error: unknown, overrides?: FromErrorOptions): ValidationError;
  /** Converts a `ValiError` instance into a `ValidationError`. */
  fromValiError<TIssue extends ValiIssueLike = ValiIssueLike>(
    error: ValiErrorLike<TIssue>,
    overrides?: FormattingOptions,
  ): ValidationError<TIssue>;
  /** Converts a single Valibot issue into a `ValidationError`. */
  fromValiIssue<TIssue extends ValiIssueLike = ValiIssueLike>(
    issue: TIssue,
    overrides?: FormattingOptions,
  ): ValidationError<TIssue>;
  /** Converts a Valibot `issues` array into a `ValidationError`. */
  fromIssues<TIssue extends ValiIssueLike = ValiIssueLike>(
    issues: readonly TIssue[],
    overrides?: FormattingOptions,
  ): ValidationError<TIssue>;
  /** Converts a `safeParse` / `safeParseAsync` result into a `ValidationError`, or `null` on success. */
  fromResult<TIssue extends ValiIssueLike = ValiIssueLike>(
    result: { readonly success: false; readonly issues: readonly TIssue[] },
    overrides?: FormattingOptions,
  ): ValidationError<TIssue>;
  fromResult(
    result: { readonly success: true; readonly output?: unknown },
    overrides?: FormattingOptions,
  ): null;
  fromResult<TIssue extends ValiIssueLike = ValiIssueLike>(
    result: SafeParseResultLike<TIssue>,
    overrides?: FormattingOptions,
  ): ValidationError<TIssue> | null;
  /** Returns validated `output` on success, or throws a `ValidationError` on failure. */
  unwrapResult<TOutput, TIssue extends ValiIssueLike = ValiIssueLike>(
    result:
      | { readonly success: true; readonly output: TOutput; readonly issues?: undefined }
      | { readonly success: false; readonly issues: readonly TIssue[] },
    overrides?: FormattingOptions,
  ): TOutput;
  /** Asserts that a `SafeParseResult` succeeded, or throws a `ValidationError`. */
  assertValid<TOutput, TIssue extends ValiIssueLike = ValiIssueLike>(
    result:
      | { readonly success: true; readonly output: TOutput; readonly issues?: undefined }
      | { readonly success: false; readonly issues: readonly TIssue[] },
    overrides?: FormattingOptions,
  ): asserts result is {
    readonly success: true;
    readonly output: TOutput;
    readonly issues?: undefined;
  };
  /** Combines multiple validation error sources into one `ValidationError`, or returns `null`. */
  mergeValidationErrors(
    sources: MergeErrorSources,
    overrides?: FormattingOptions,
  ): ValidationError | null;
  /** Returns a reusable converter for `.catch(...)` pipelines. */
  toValidationError(overrides?: FromErrorOptions): (error: unknown) => ValidationError;
  /** Formats an array of issues using the cached builder (or merged overrides). */
  formatMessage(issues: readonly ValiIssueLike[], overrides?: MessageBuilderOptions): string;
  /** Returns formatted per-issue strings without the top-level prefix. */
  toArray(input: IssueSource, overrides?: MessageBuilderOptions): string[];
  /** Returns `{ root: string[], nested: Record<string, string[]> }`. */
  toFlat(input: IssueSource, overrides?: StructuredFormatOptions): FlatValidationErrors;
  /** Returns a flat `Record<string, string[]>` map. */
  toFieldErrors(input: IssueSource, overrides?: StructuredFormatOptions): Record<string, string[]>;
  /** Returns a `Record<string, string>` map with only the first error per field. */
  toFirstFieldError(
    input: IssueSource,
    overrides?: StructuredFormatOptions,
  ): Record<string, string>;
  /** Returns all formatted error messages for a single field path. */
  getFieldErrors(input: IssueSource, path: string, overrides?: FieldLookupOptions): string[];
  /** Returns the first formatted error message for a single field path, or `undefined`. */
  getFieldError(
    input: IssueSource,
    path: string,
    overrides?: FieldLookupOptions,
  ): string | undefined;
  /** Returns `true` if a field path has at least one validation error. */
  hasFieldError(input: IssueSource, path: string, overrides?: FieldLookupOptions): boolean;
  /** Returns a nested error tree matching the schema structure. */
  toNestedErrors(input: IssueSource, overrides?: NestedFormatOptions): NestedValidationErrors;
}

function mergeFormatting(
  defaults: FromErrorOptions,
  overrides?: FormattingOptions,
): FormattingOptions {
  if (!overrides) {
    return defaults.messageBuilder ? { messageBuilder: defaults.messageBuilder } : defaults;
  }
  if ('messageBuilder' in overrides && overrides.messageBuilder !== undefined) {
    return overrides;
  }
  const { messageBuilder: _ignored, ...restDefaults } = defaults;
  return { ...restDefaults, ...overrides };
}

function mergeFromError(
  defaults: FromErrorOptions,
  overrides?: FromErrorOptions,
): FromErrorOptions {
  if (!overrides) return defaults;
  return { ...defaults, ...overrides };
}

function mergeStructured<T extends StructuredFormatOptions & { errorsKey?: string }>(
  defaults: FromErrorOptions,
  overrides?: T,
): T {
  const base: StructuredFormatOptions & { errorsKey?: string } = {
    pathFormat: defaults.pathFormat,
    formatPath: defaults.formatPath,
    includeReceived: defaults.includeReceived,
    redactPaths: defaults.redactPaths,
    capitalize: defaults.capitalize,
    deduplicate: defaults.deduplicate,
    unionStrategy: defaults.unionStrategy,
    maxUnionDepth: defaults.maxUnionDepth,
    unionSeparator: defaults.unionSeparator,
    rootKey: defaults.rootKey,
    errorsKey: defaults.errorsKey,
  };
  return (overrides ? { ...base, ...overrides } : base) as T;
}

/**
 * Creates a reusable formatter pre-configured with shared defaults (prefix, locale preset,
 * privacy rules, path formatting, union strategy, `rootKey`, `errorsKey`, etc.).
 *
 * @example
 * ```ts
 * const fmt = createFormatter({
 *   prefix: 'API Error',
 *   redactPaths: ['password', 'auth.*'],
 *   rootKey: '$form',
 * });
 * const err = fmt.fromResult(result);
 * ```
 */
export function createFormatter(defaultOptions: FromErrorOptions = {}): ValidationErrorFormatter {
  const cachedBuilder = defaultOptions.messageBuilder ?? createMessageBuilder(defaultOptions);
  const cachedFormatting: FormattingOptions = { messageBuilder: cachedBuilder };

  const resolveFormatting = (overrides?: FormattingOptions): FormattingOptions =>
    overrides ? mergeFormatting(defaultOptions, overrides) : cachedFormatting;

  const formatterFromResult = ((
    result: SafeParseResultLike,
    overrides?: FormattingOptions,
  ): ValidationError | null =>
    fromResult(result, resolveFormatting(overrides))) as ValidationErrorFormatter['fromResult'];

  const formatterAssertValid: ValidationErrorFormatter['assertValid'] = (result, overrides) => {
    assertValid(result, resolveFormatting(overrides));
  };

  return {
    fromError(error, overrides) {
      const merged = overrides
        ? mergeFromError(defaultOptions, overrides)
        : { ...defaultOptions, messageBuilder: cachedBuilder };
      return fromError(error, merged);
    },
    fromValiError(error, overrides) {
      return fromValiError(error, resolveFormatting(overrides));
    },
    fromValiIssue(issue, overrides) {
      return fromValiIssue(issue, resolveFormatting(overrides));
    },
    fromIssues(issues, overrides) {
      return fromIssues(issues, resolveFormatting(overrides));
    },
    fromResult: formatterFromResult,
    unwrapResult(result, overrides) {
      return unwrapResult(result, resolveFormatting(overrides));
    },
    assertValid: formatterAssertValid,
    mergeValidationErrors(sources, overrides) {
      return mergeValidationErrors(sources, resolveFormatting(overrides));
    },
    toValidationError(overrides) {
      const merged = overrides
        ? mergeFromError(defaultOptions, overrides)
        : { ...defaultOptions, messageBuilder: cachedBuilder };
      return (error: unknown) => fromError(error, merged);
    },
    formatMessage(issues, overrides) {
      if (!overrides) return cachedBuilder(issues);
      const { messageBuilder: _ignored, ...restDefaults } = defaultOptions;
      return createMessageBuilder({ ...restDefaults, ...overrides })(issues);
    },
    toArray(input, overrides) {
      if (!overrides) return toArray(input, defaultOptions);
      const { messageBuilder: _ignored, ...restDefaults } = defaultOptions;
      return toArray(input, { ...restDefaults, ...overrides });
    },
    toFlat(input, overrides) {
      return toFlat(input, mergeStructured(defaultOptions, overrides));
    },
    toFieldErrors(input, overrides) {
      return toFieldErrors(input, mergeStructured(defaultOptions, overrides));
    },
    toFirstFieldError(input, overrides) {
      return toFirstFieldError(input, mergeStructured(defaultOptions, overrides));
    },
    getFieldErrors(input, path, overrides) {
      return getFieldErrors(input, path, mergeStructured(defaultOptions, overrides));
    },
    getFieldError(input, path, overrides) {
      return getFieldError(input, path, mergeStructured(defaultOptions, overrides));
    },
    hasFieldError(input, path, overrides) {
      return hasFieldError(input, path, mergeStructured(defaultOptions, overrides));
    },
    toNestedErrors(input, overrides) {
      return toNestedErrors(input, mergeStructured(defaultOptions, overrides));
    },
  };
}
