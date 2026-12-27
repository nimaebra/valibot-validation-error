import type { IssueSource, MessageBuilderOptions, ValidationErrorLikeInput } from './types.js';

export type { IssueSource, ValidationErrorLikeInput };

/** Standard RFC 9457 / RFC 7807 media type for Problem Details JSON responses. */
export const PROBLEM_JSON_CONTENT_TYPE = 'application/problem+json' as const;

/** A single RFC 9457 Problem Details validation error item with an RFC 6901 JSON Pointer. */
export interface ProblemDetailErrorItem {
  readonly pointer: string;
  readonly message: string;
  readonly kind?: string;
  readonly type?: string;
}

/** RFC 9457 / RFC 7807 Problem Details response payload for validation failures. */
export interface ProblemDetails {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly detail: string;
  readonly instance?: string;
  readonly errors: readonly ProblemDetailErrorItem[];
  readonly [extension: string]: unknown;
}

/** Options accepted by `toProblemDetails`. */
export interface ProblemDetailsOptions extends Omit<MessageBuilderOptions, 'pathFormat'> {
  /** URI reference identifying the problem type. @default 'about:blank' */
  type?: string;
  /** Short, human-readable summary of the problem type. @default 'Validation Failed' */
  title?: string;
  /** HTTP status code for this validation failure. @default 400 */
  status?: number;
  /** URI reference identifying the specific occurrence (e.g. request path). */
  instance?: string;
  /** Additional RFC 9457 extension members (e.g. `requestId`, `traceId`). Reserved core keys cannot be overwritten. */
  extensions?: Record<string, unknown>;
}

/** Standard `HeadersInit`-compatible type that works without requiring DOM lib in TypeScript. */
export type ResponseHeadersInit =
  Headers | ReadonlyArray<readonly [string, string]> | Record<string, string>;

/** Options accepted by `toProblemDetailsResponse`. */
export interface ProblemDetailsResponseOptions extends ProblemDetailsOptions {
  /** Additional HTTP response headers merged with default `Content-Type: application/problem+json; charset=utf-8`. */
  headers?: ResponseHeadersInit;
}

/** Reusable RFC 9457 HTTP error formatter bound to shared default options. */
export interface HttpErrorFormatter {
  /** Converts any `IssueSource` into an RFC 9457 Problem Details object. */
  toProblemDetails(input: IssueSource, overrides?: ProblemDetailsOptions): ProblemDetails;
  /** Converts any `IssueSource` into a Fetch API `Response` with `application/problem+json`. */
  toProblemDetailsResponse(input: IssueSource, overrides?: ProblemDetailsResponseOptions): Response;
}
