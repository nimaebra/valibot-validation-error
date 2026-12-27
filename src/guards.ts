import { ValidationError } from './error.js';
import type { ValiErrorLike } from './types.js';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Checks whether an unknown value is an instance of `ValidationError` from this package copy.
 *
 * @example
 * ```ts
 * if (isValidationError(err)) console.error(err.details);
 * ```
 */
export function isValidationError(error: unknown): error is ValidationError {
  return error instanceof ValidationError;
}

/**
 * Cross-realm and multi-version safe duck-typed guard for `ValidationError`-like objects.
 *
 * @example
 * ```ts
 * if (isValidationErrorLike(err)) return err.toJSON();
 * ```
 */
export function isValidationErrorLike(error: unknown): error is ValidationError {
  return (
    isObject(error) &&
    error.name === 'ValibotValidationError' &&
    typeof error.message === 'string' &&
    Array.isArray(error.details)
  );
}

/**
 * Cross-realm and multi-version safe duck-typed guard for Valibot `ValiError`-like objects.
 *
 * @example
 * ```ts
 * if (isValiErrorLike(err)) return toProblemDetailsResponse(err, { status: 422 });
 * ```
 */
export function isValiErrorLike(error: unknown): error is ValiErrorLike {
  if (
    !isObject(error) ||
    error.name !== 'ValiError' ||
    typeof error.message !== 'string' ||
    !Array.isArray(error.issues)
  ) {
    return false;
  }

  for (let i = 0; i < error.issues.length; i++) {
    const issue: unknown = error.issues[i];
    if (!isObject(issue) || typeof issue.message !== 'string' || typeof issue.type !== 'string') {
      return false;
    }
  }

  return true;
}
