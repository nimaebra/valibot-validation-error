import { fromError, fromIssues, fromResult, fromValiError, fromValiIssue } from './converters.js';
import type { ValidationError } from './error.js';
import { createMessageBuilder } from './message-builder.js';
import { toArray, toFieldErrors, toFirstFieldError, toFlat, toNestedErrors } from './structured.js';
import type {
  FlatValidationErrors,
  FormattingOptions,
  FromErrorOptions,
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
  /** Returns a reusable converter for `.catch(...)` pipelines. */
  toValidationError(overrides?: FromErrorOptions): (error: unknown) => ValidationError;
  /** Formats an array of issues using the cached builder (or merged overrides). */
  formatMessage(issues: readonly ValiIssueLike[], overrides?: MessageBuilderOptions): string;
  /** Returns formatted per-issue strings without the top-level prefix. */
  toArray(issues: readonly ValiIssueLike[], overrides?: MessageBuilderOptions): string[];
  /** Returns `{ root: string[], nested: Record<string, string[]> }`. */
  toFlat(
    issues: readonly ValiIssueLike[],
    overrides?: StructuredFormatOptions,
  ): FlatValidationErrors;
  /** Returns a flat `Record<string, string[]>` map. */
  toFieldErrors(
    issues: readonly ValiIssueLike[],
    overrides?: StructuredFormatOptions,
  ): Record<string, string[]>;
  /** Returns a `Record<string, string>` map with only the first error per field. */
  toFirstFieldError(
    issues: readonly ValiIssueLike[],
    overrides?: StructuredFormatOptions,
  ): Record<string, string>;
  /** Returns a nested error tree matching the schema structure. */
  toNestedErrors(
    issues: readonly ValiIssueLike[],
    overrides?: NestedFormatOptions,
  ): NestedValidationErrors;
}

function mergeFormatting(
  defaults: FromErrorOptions,
  overrides?: FormattingOptions,
): FormattingOptions {
  if (!overrides) {
    return defaults.messageBuilder ? { messageBuilder: defaults.messageBuilder } : defaults;
  }
  if ('messageBuilder' in overrides) {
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

function mergeStructured<T extends StructuredFormatOptions>(
  defaults: FromErrorOptions,
  overrides?: T,
): T {
  const base: StructuredFormatOptions = {
    pathFormat: defaults.pathFormat,
    formatPath: defaults.formatPath,
    includeReceived: defaults.includeReceived,
    redactPaths: defaults.redactPaths,
    capitalize: defaults.capitalize,
    deduplicate: defaults.deduplicate,
    unionStrategy: defaults.unionStrategy,
    maxUnionDepth: defaults.maxUnionDepth,
    unionSeparator: defaults.unionSeparator,
  };
  return (overrides ? { ...base, ...overrides } : base) as T;
}

/**
 * Creates a reusable formatter pre-configured with shared defaults (prefix, locale preset,
 * privacy rules, path formatting, union strategy, etc.).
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
    toArray(issues, overrides) {
      if (!overrides) return toArray(issues, defaultOptions);
      const { messageBuilder: _ignored, ...restDefaults } = defaultOptions;
      return toArray(issues, { ...restDefaults, ...overrides });
    },
    toFlat(issues, overrides) {
      return toFlat(issues, mergeStructured(defaultOptions, overrides));
    },
    toFieldErrors(issues, overrides) {
      return toFieldErrors(issues, mergeStructured(defaultOptions, overrides));
    },
    toFirstFieldError(issues, overrides) {
      return toFirstFieldError(issues, mergeStructured(defaultOptions, overrides));
    },
    toNestedErrors(issues, overrides) {
      return toNestedErrors(issues, mergeStructured(defaultOptions, overrides));
    },
  };
}
