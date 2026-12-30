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
  readonly path?: ReadonlyArray<PropertyKey | StandardSchemaPathSegment> | undefined;
}

/** Structural representation of a Standard Schema v1 validation result. */
export type StandardSchemaResultLike =
  | { readonly value: unknown; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardSchemaIssueLike> };

/** Structural representation of any Standard Schema v1 compatible schema. */
export interface StandardSchemaLike<TOutput = unknown> {
  readonly '~standard': {
    validate(value: unknown): StandardSchemaResultLike | Promise<StandardSchemaResultLike>;
    readonly types?: { readonly output: TOutput } | undefined;
  };
}

/** Infers the output type of a Standard Schema v1 compatible schema. */
export type InferStandardOutput<TSchema extends StandardSchemaLike> = NonNullable<
  TSchema['~standard']['types']
>['output'];

function isSegmentObject(
  segment: PropertyKey | StandardSchemaPathSegment,
): segment is StandardSchemaPathSegment {
  return typeof segment === 'object' && segment !== null && 'key' in segment;
}

function isValiPathItemLike(segment: unknown): segment is IssuePathItemLike {
  if (typeof segment !== 'object' || segment === null) return false;
  const s = segment as Record<string, unknown>;
  return typeof s.type === 'string' && typeof s.origin === 'string' && 'key' in s;
}

function toValiPathItem(segment: PropertyKey | StandardSchemaPathSegment): IssuePathItemLike {
  if (isValiPathItemLike(segment)) {
    return segment;
  }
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

const TRAILING_RECEIVED_RE = /: Received ((?:"(?:[^"\\]|\\.)*"|\S+))$/;
const BUT_RECEIVED_QUOTED_RE = / but received ("(?:[^"\\]|\\.)*")$/;

function inferStrippedReceived(message: string): { received: string; input?: unknown } {
  const trailing = TRAILING_RECEIVED_RE.exec(message);
  if (trailing?.[1]) {
    return { received: trailing[1] };
  }
  const butQuoted = BUT_RECEIVED_QUOTED_RE.exec(message);
  if (butQuoted?.[1]) {
    return { received: butQuoted[1], input: '' };
  }
  return { received: 'unknown' };
}

function toValiIssue(issue: StandardSchemaIssueLike): ValiIssueLike {
  const path = issue.path?.length ? issue.path.map(toValiPathItem) : undefined;
  const raw = issue as unknown as Record<string, unknown>;

  if (
    typeof raw.kind === 'string' &&
    typeof raw.type === 'string' &&
    typeof raw.received === 'string'
  ) {
    const nested = Array.isArray(raw.issues)
      ? (raw.issues as readonly StandardSchemaIssueLike[]).map(toValiIssue)
      : undefined;
    return {
      kind: raw.kind,
      type: raw.type,
      input: raw.input,
      expected: typeof raw.expected === 'string' || raw.expected === null ? raw.expected : null,
      received: raw.received,
      message: issue.message,
      requirement: raw.requirement,
      path,
      issues: nested,
      lang: typeof raw.lang === 'string' ? raw.lang : undefined,
      abortEarly: typeof raw.abortEarly === 'boolean' ? raw.abortEarly : undefined,
      abortPipeEarly: typeof raw.abortPipeEarly === 'boolean' ? raw.abortPipeEarly : undefined,
    };
  }

  const inferred = inferStrippedReceived(issue.message);
  return {
    kind: 'validation',
    type: 'standard',
    input: inferred.input,
    expected: null,
    received: inferred.received,
    message: issue.message,
    path,
  };
}

/**
 * Converts a Standard Schema v1 `issues` array into a privacy-safe `ValidationError`.
 * Preserves Valibot issue metadata when present so default redaction and `redactPaths` apply.
 *
 * @example
 * ```ts
 * import { fromStandardIssues } from 'valibot-validation-error/standard-schema';
 * const err = fromStandardIssues(result.issues);
 * ```
 */
export function fromStandardIssues(
  issues: readonly StandardSchemaIssueLike[],
  options?: FormattingOptions,
): ValidationError {
  return fromIssues(issues.map(toValiIssue), options);
}

/**
 * Converts a Standard Schema v1 validation result into a privacy-safe `ValidationError`,
 * or returns `null` when validation succeeded.
 *
 * @example
 * ```ts
 * import { fromStandardResult } from 'valibot-validation-error/standard-schema';
 * const result = await schema['~standard'].validate(input);
 * const err = fromStandardResult(result);
 * ```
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

/**
 * Validates `input` with any Standard Schema v1 library (Valibot, Zod, ArkType, ...) and
 * resolves with the typed output, or rejects with a privacy-safe `ValidationError`.
 *
 * @example
 * ```ts
 * import { parseStandard } from 'valibot-validation-error/standard-schema';
 * const user = await parseStandard(UserSchema, await request.json(), { prefix: 'Bad request' });
 * ```
 */
export async function parseStandard<TSchema extends StandardSchemaLike>(
  schema: TSchema,
  input: unknown,
  options?: FormattingOptions,
): Promise<InferStandardOutput<TSchema>> {
  const result = await schema['~standard'].validate(input);
  if (result.issues) {
    throw fromStandardIssues(result.issues, options);
  }
  return result.value as InferStandardOutput<TSchema>;
}
