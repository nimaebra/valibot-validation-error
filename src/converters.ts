import { ValidationError } from './error.js';
import { isValidationError, isValidationErrorLike, isValiErrorLike } from './guards.js';
import { extractIssues } from './input.js';
import { createMessageBuilder } from './message-builder.js';
import type {
  FormattingOptions,
  FromErrorOptions,
  IssuePathItemLike,
  IssueSource,
  MergeErrorSources,
  MessageBuilder,
  MessageBuilderOptions,
  SafeParseResultLike,
  ValiErrorLike,
  ValiIssueLike,
} from './types.js';

function resolveMessageBuilder(options?: FormattingOptions): MessageBuilder {
  if (options && 'messageBuilder' in options && options.messageBuilder) {
    return options.messageBuilder;
  }
  return createMessageBuilder(options as MessageBuilderOptions);
}

/**
 * Converts a Valibot `issues` array into a `ValidationError`.
 *
 * @example
 * ```ts
 * const err = fromIssues(result.issues, { prefix: 'Invalid payload' });
 * ```
 */
export function fromIssues<TIssue extends ValiIssueLike = ValiIssueLike>(
  issues: readonly TIssue[],
  options?: FormattingOptions,
): ValidationError<TIssue> {
  const builder = resolveMessageBuilder(options);
  return new ValidationError<TIssue>(builder(issues), { details: issues });
}

/**
 * Converts a single Valibot issue into a `ValidationError`.
 *
 * @example
 * ```ts
 * const err = fromValiIssue(result.issues[0]);
 * ```
 */
export function fromValiIssue<TIssue extends ValiIssueLike = ValiIssueLike>(
  issue: TIssue,
  options?: FormattingOptions,
): ValidationError<TIssue> {
  return fromIssues([issue], options);
}

/**
 * Converts a Valibot `ValiError` instance into a `ValidationError`, preserving `issues` and `cause`.
 *
 * @example
 * ```ts
 * const err = fromValiError(valiError, { pathFormat: 'pointer' });
 * ```
 */
export function fromValiError<TIssue extends ValiIssueLike = ValiIssueLike>(
  error: ValiErrorLike<TIssue>,
  options?: FormattingOptions,
): ValidationError<TIssue> {
  const builder = resolveMessageBuilder(options);
  return new ValidationError<TIssue>(builder(error.issues), {
    details: error.issues,
    cause: error,
  });
}

/**
 * Converts a Valibot `safeParse` / `safeParseAsync` result into a `ValidationError`,
 * or returns `null` when validation succeeded.
 *
 * @example
 * ```ts
 * const err = fromResult(v.safeParse(UserSchema, input));
 * if (err) console.error(err.toString());
 * ```
 */
export function fromResult<TIssue extends ValiIssueLike = ValiIssueLike>(
  result: { readonly success: false; readonly issues: readonly TIssue[] },
  options?: FormattingOptions,
): ValidationError<TIssue>;
export function fromResult(
  result: { readonly success: true; readonly output?: unknown },
  options?: FormattingOptions,
): null;
export function fromResult<TIssue extends ValiIssueLike = ValiIssueLike>(
  result: SafeParseResultLike<TIssue>,
  options?: FormattingOptions,
): ValidationError<TIssue> | null;
export function fromResult<TIssue extends ValiIssueLike = ValiIssueLike>(
  result: SafeParseResultLike<TIssue>,
  options?: FormattingOptions,
): ValidationError<TIssue> | null {
  if (result.success) {
    return null;
  }
  return fromIssues(result.issues, options);
}

/**
 * Safely converts an `unknown` caught value into a `ValidationError`.
 * Handles `ValidationError`, cross-realm `ValidationErrorLike`, `ValiErrorLike`,
 * standard `Error`, and arbitrary thrown values.
 *
 * @example
 * ```ts
 * try {
 *   v.parse(UserSchema, input);
 * } catch (err) {
 *   console.error(fromError(err).toString());
 * }
 * ```
 */
export function fromError(error: unknown, options?: FromErrorOptions): ValidationError {
  const fallbackMessage = options?.fallbackMessage ?? 'Unknown validation error';

  if (isValidationError(error)) {
    return error;
  }

  if (isValidationErrorLike(error)) {
    return new ValidationError(error.message, {
      details: error.details,
      cause: error,
    });
  }

  if (isValiErrorLike(error)) {
    return fromValiError(error, options);
  }

  if (error instanceof Error) {
    return new ValidationError(error.message || fallbackMessage, {
      cause: error,
    });
  }

  const message = typeof error === 'string' && error.length > 0 ? error : fallbackMessage;
  return new ValidationError(message, { cause: error });
}

/**
 * Returns a reusable converter function `(error: unknown) => ValidationError`
 * suitable for functional and promise `.catch(...)` pipelines.
 *
 * @example
 * ```ts
 * const user = await validateAsync(input).catch((err) => {
 *   throw toValidationError({ prefix: 'API error' })(err);
 * });
 * ```
 */
export function toValidationError(options?: FromErrorOptions): (error: unknown) => ValidationError {
  return (error: unknown) => fromError(error, options);
}

/**
 * Returns the validated `output` from a `SafeParseResult`, or throws a privacy-safe
 * `ValidationError` when validation failed.
 *
 * @example
 * ```ts
 * const user = unwrapResult(v.safeParse(UserSchema, payload), { prefix: 'Bad request' });
 * ```
 */
export function unwrapResult<TOutput, TIssue extends ValiIssueLike = ValiIssueLike>(
  result:
    | { readonly success: true; readonly output: TOutput; readonly issues?: undefined }
    | { readonly success: false; readonly issues: readonly TIssue[] },
  options?: FormattingOptions,
): TOutput {
  if (result.success) {
    return result.output;
  }
  throw fromIssues(result.issues, options);
}

/**
 * Asserts that a `SafeParseResult` succeeded, narrowing `result` to the success branch,
 * or throws a privacy-safe `ValidationError` when validation failed.
 *
 * @example
 * ```ts
 * const res = v.safeParse(UserSchema, payload);
 * assertValid(res, { prefix: 'Invalid config' });
 * console.log(res.output);
 * ```
 */
export function assertValid<TOutput, TIssue extends ValiIssueLike = ValiIssueLike>(
  result:
    | { readonly success: true; readonly output: TOutput; readonly issues?: undefined }
    | { readonly success: false; readonly issues: readonly TIssue[] },
  options?: FormattingOptions,
): asserts result is {
  readonly success: true;
  readonly output: TOutput;
  readonly issues?: undefined;
} {
  if (!result.success) {
    throw fromIssues(result.issues, options);
  }
}

/**
 * Combines multiple validation error sources (`ValidationError`, `ValiError`,
 * `SafeParseResult`, or raw issues arrays) into a single `ValidationError`, or
 * returns `null` when no issues are present.
 *
 * When passed a record `{ params, query, body }`, each source's issues receive
 * an immutable leading object path segment matching its key.
 *
 * @example
 * ```ts
 * const merged = mergeValidationErrors({
 *   params: v.safeParse(ParamsSchema, req.params),
 *   body: v.safeParse(BodySchema, req.body),
 * });
 * ```
 */
export function mergeValidationErrors(
  sources: MergeErrorSources,
  options?: FormattingOptions,
): ValidationError | null {
  const merged: ValiIssueLike[] = [];

  if (Array.isArray(sources)) {
    const list = sources as readonly (IssueSource | null | undefined)[];
    for (let i = 0; i < list.length; i++) {
      const source = list[i];
      if (!source) continue;
      const issues = extractIssues(source);
      for (let j = 0; j < issues.length; j++) {
        const issue = issues[j];
        if (issue) merged.push(issue);
      }
    }
  } else {
    const record = sources as Readonly<Record<string, IssueSource | null | undefined>>;
    const keys = Object.keys(record);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (key === undefined) continue;
      const source = record[key];
      if (!source) continue;
      const issues = extractIssues(source);
      if (issues.length === 0) continue;
      const prefixItem: IssuePathItemLike = {
        type: 'object',
        origin: 'value',
        input: undefined,
        key,
        value: undefined,
      };
      for (let j = 0; j < issues.length; j++) {
        const issue = issues[j];
        if (!issue) continue;
        const nextPath: readonly IssuePathItemLike[] = issue.path
          ? [prefixItem, ...issue.path]
          : [prefixItem];
        merged.push({ ...issue, path: nextPath });
      }
    }
  }

  if (merged.length === 0) {
    return null;
  }
  return fromIssues(merged, options);
}
