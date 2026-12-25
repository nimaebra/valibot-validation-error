import { ValidationError } from './error.js';
import { isValiErrorLike, isValidationError, isValidationErrorLike } from './guards.js';
import { createMessageBuilder } from './message-builder.js';
import type {
  FormattingOptions,
  FromErrorOptions,
  MessageBuilder,
  SafeParseResultLike,
  ValiErrorLike,
  ValiIssueLike,
} from './types.js';

function resolveMessageBuilder(options?: FormattingOptions): MessageBuilder {
  if (options && 'messageBuilder' in options) {
    return options.messageBuilder;
  }
  return createMessageBuilder(options);
}

/**
 * Converts a Valibot `issues` array into a `ValidationError`.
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
 */
export function fromValiIssue<TIssue extends ValiIssueLike = ValiIssueLike>(
  issue: TIssue,
  options?: FormattingOptions,
): ValidationError<TIssue> {
  return fromIssues([issue], options);
}

/**
 * Converts a Valibot `ValiError` instance into a `ValidationError`, preserving `issues` and `cause`.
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
 */
export function toValidationError(options?: FromErrorOptions): (error: unknown) => ValidationError {
  return (error: unknown) => fromError(error, options);
}
