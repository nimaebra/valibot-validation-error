import type { IssueSource, ValiErrorLike, ValiIssueLike } from './types.js';

/**
 * Extracts a readonly issues array from a `ValidationError`, `ValiError`,
 * `SafeParseResult`, or raw issues array. Returns an empty array for successful results.
 */
export function extractIssues<TIssue extends ValiIssueLike = ValiIssueLike>(
  input: IssueSource<TIssue>,
): readonly TIssue[] {
  if (Array.isArray(input)) {
    return input;
  }
  if ('success' in input) {
    return input.success ? [] : input.issues;
  }
  if ('details' in input && Array.isArray(input.details)) {
    return input.details;
  }
  return (input as ValiErrorLike<TIssue>).issues;
}
