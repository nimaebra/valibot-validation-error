import { fromIssues } from './converters.js';
import type { ValidationError } from './error.js';
import type { FormattingOptions, IssuePathItemLike, ValiIssueLike } from './types.js';

/** Structural representation of a Standard Schema v1 path segment object. */
export interface StandardSchemaPathSegment {
  readonly key: PropertyKey;
}

/** Structural representation of a Standard Schema v1 issue. */
export interface StandardSchemaIssueLike {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | StandardSchemaPathSegment>;
}

/** Structural representation of a Standard Schema v1 validation result. */
export type StandardSchemaResultLike =
  | { readonly value: unknown; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardSchemaIssueLike> };

function isSegmentObject(
  segment: PropertyKey | StandardSchemaPathSegment,
): segment is StandardSchemaPathSegment {
  return typeof segment === 'object' && segment !== null && 'key' in segment;
}

function toValiPathItem(segment: PropertyKey | StandardSchemaPathSegment): IssuePathItemLike {
  const key: PropertyKey = isSegmentObject(segment) ? segment.key : segment;
  const type = typeof key === 'number' ? 'array' : typeof key === 'string' ? 'object' : 'unknown';
  return {
    type,
    origin: 'value',
    input: undefined,
    key,
    value: undefined,
  };
}

function toValiIssue(issue: StandardSchemaIssueLike): ValiIssueLike {
  return {
    kind: 'validation',
    type: 'standard',
    input: undefined,
    expected: null,
    received: 'unknown',
    message: issue.message,
    path: issue.path?.length ? issue.path.map(toValiPathItem) : undefined,
  };
}

/**
 * Converts a Standard Schema v1 `issues` array into a `ValidationError`.
 */
export function fromStandardIssues(
  issues: readonly StandardSchemaIssueLike[],
  options?: FormattingOptions,
): ValidationError {
  return fromIssues(issues.map(toValiIssue), options);
}

/**
 * Converts a Standard Schema v1 validation result into a `ValidationError`,
 * or returns `null` when validation succeeded.
 */
export function fromStandardResult(
  result: { readonly issues: readonly StandardSchemaIssueLike[] },
  options?: FormattingOptions,
): ValidationError;
export function fromStandardResult(
  result: { readonly value: unknown; readonly issues?: undefined },
  options?: FormattingOptions,
): null;
export function fromStandardResult(
  result: StandardSchemaResultLike,
  options?: FormattingOptions,
): ValidationError | null;
export function fromStandardResult(
  result: StandardSchemaResultLike,
  options?: FormattingOptions,
): ValidationError | null {
  if (!result.issues) {
    return null;
  }
  return fromStandardIssues(result.issues, options);
}
