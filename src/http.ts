import {
  type HttpErrorFormatter,
  PROBLEM_JSON_CONTENT_TYPE,
  type ProblemDetailErrorItem,
  type ProblemDetails,
  type ProblemDetailsOptions,
  type ProblemDetailsResponseOptions,
  type ResponseHeadersInit,
} from './http-types.js';
import { extractIssues } from './input.js';
import { createMessageBuilder } from './message-builder.js';
import { formatPath } from './path.js';
import { capitalizeFirst, sanitizeIssueMessage, shouldRedactPath } from './sanitize.js';
import { defineSafeProp } from './structured.js';
import { expandIssues } from './sub-issues.js';
import type { IssueSource, MessageBuilderOptions, ValiIssueLike } from './types.js';

export {
  type HttpErrorFormatter,
  type IssueSource,
  PROBLEM_JSON_CONTENT_TYPE,
  type ProblemDetailErrorItem,
  type ProblemDetails,
  type ProblemDetailsOptions,
  type ProblemDetailsResponseOptions,
  type ResponseHeadersInit,
  type ValidationErrorLikeInput,
} from './http-types.js';

const RESERVED_PROBLEM_KEYS = new Set(['type', 'title', 'status', 'detail', 'instance', 'errors']);

function applyHeaders(target: Headers, source?: ResponseHeadersInit): void {
  if (!source) return;
  if (source instanceof Headers) {
    source.forEach((value, key) => {
      target.set(key, value);
    });
    return;
  }
  if (Array.isArray(source)) {
    for (let i = 0; i < source.length; i++) {
      const entry = source[i];
      if (entry) target.set(entry[0], entry[1]);
    }
    return;
  }
  const record = source as Record<string, string>;
  const keys = Object.keys(record);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (key === undefined) continue;
    const value = record[key];
    if (value !== undefined) target.set(key, value);
  }
}

function mergeHeaders(base?: ResponseHeadersInit, override?: ResponseHeadersInit): Headers {
  const headers = new Headers();
  applyHeaders(headers, base);
  applyHeaders(headers, override);
  if (!headers.has('content-type')) {
    headers.set('content-type', `${PROBLEM_JSON_CONTENT_TYPE}; charset=utf-8`);
  }
  return headers;
}

/**
 * Converts a `ValidationError`, `ValiError`, `SafeParseResult`, or raw Valibot `issues` array
 * into an RFC 9457 / RFC 7807 Problem Details JSON object using RFC 6901 JSON Pointers.
 *
 * @example
 * ```ts
 * import { toProblemDetails } from 'valibot-validation-error/http';
 * const problem = toProblemDetails(result, { status: 422, instance: '/api/orders' });
 * ```
 */
export function toProblemDetails(
  input: IssueSource,
  options?: ProblemDetailsOptions,
): ProblemDetails {
  const issues = extractIssues(input);
  const type = options?.type ?? 'about:blank';
  const title = options?.title ?? 'Validation Failed';
  const status = options?.status ?? 400;
  const includeReceived = options?.includeReceived ?? false;
  const redactPaths = options?.redactPaths;
  const capitalize = options?.capitalize ?? true;
  const deduplicate = options?.deduplicate ?? true;
  const unionStrategy = options?.unionStrategy ?? 'smart';
  const maxUnionDepth = options?.maxUnionDepth ?? 5;

  const builderOpts: MessageBuilderOptions = {
    ...options,
    prefix: options?.prefix !== undefined ? options.prefix : null,
    pathFormat: 'pointer',
  };
  const detail = createMessageBuilder(builderOpts)(issues);

  const expanded = expandIssues(issues, unionStrategy, maxUnionDepth);
  const errors: ProblemDetailErrorItem[] = [];
  const seen = deduplicate ? new Set<string>() : undefined;

  const pushLeaf = (issue: ValiIssueLike): void => {
    const dotPath = redactPaths ? formatPath(issue.path, 'dot') : undefined;
    const allowReceived = includeReceived && !shouldRedactPath(dotPath, issue, redactPaths);
    const raw = sanitizeIssueMessage(issue, allowReceived);
    const message = capitalize ? capitalizeFirst(raw) : raw;
    const pointer = formatPath(issue.path, 'pointer') ?? '';
    if (seen) {
      const key = `${pointer}\0${message}`;
      if (seen.has(key)) return;
      seen.add(key);
    }
    errors.push({
      pointer,
      message,
      kind: issue.kind,
      type: issue.type,
    });
  };

  const collect = (nodes: readonly ReturnType<typeof expandIssues>[number][]): void => {
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      if (!node) continue;
      if (node.kind === 'leaf') {
        pushLeaf(node.issue);
      } else {
        for (let j = 0; j < node.branches.length; j++) {
          const branch = node.branches[j];
          if (branch) collect(branch);
        }
      }
    }
  };
  collect(expanded);

  const problem: Record<string, unknown> = { type, title, status, detail };
  if (options?.instance !== undefined) {
    problem.instance = options.instance;
  }
  problem.errors = errors;

  if (options?.extensions) {
    const extKeys = Object.keys(options.extensions);
    for (let i = 0; i < extKeys.length; i++) {
      const key = extKeys[i];
      if (key === undefined || RESERVED_PROBLEM_KEYS.has(key)) continue;
      defineSafeProp(problem, key, options.extensions[key]);
    }
  }

  return problem as ProblemDetails;
}

/**
 * Returns a standard Fetch API `Response` containing an RFC 9457 Problem Details JSON body
 * with `Content-Type: application/problem+json; charset=utf-8` (unless overridden).
 *
 * @example
 * ```ts
 * import { toProblemDetailsResponse } from 'valibot-validation-error/http';
 * return toProblemDetailsResponse(result, { status: 422 });
 * ```
 */
export function toProblemDetailsResponse(
  input: IssueSource,
  options?: ProblemDetailsResponseOptions,
): Response {
  const problem = toProblemDetails(input, options);
  const headers = mergeHeaders(undefined, options?.headers);
  return new Response(JSON.stringify(problem), {
    status: problem.status,
    headers,
  });
}

/**
 * Creates a reusable RFC 9457 HTTP error formatter bound to shared default options,
 * merging `extensions` and `headers` across defaults and per-call overrides.
 *
 * @example
 * ```ts
 * import { createHttpFormatter } from 'valibot-validation-error/http';
 * const httpError = createHttpFormatter({
 *   type: 'https://api.example.com/errors/validation',
 *   status: 422,
 *   headers: { 'x-api-version': '1' },
 * });
 * return httpError.toProblemDetailsResponse(result, { instance: '/orders' });
 * ```
 */
export function createHttpFormatter(
  defaultOptions: ProblemDetailsResponseOptions = {},
): HttpErrorFormatter {
  const mergeOpts = (overrides?: ProblemDetailsOptions): ProblemDetailsOptions => {
    if (!overrides) return defaultOptions;
    const extensions =
      defaultOptions.extensions || overrides.extensions
        ? { ...defaultOptions.extensions, ...overrides.extensions }
        : undefined;
    return extensions
      ? { ...defaultOptions, ...overrides, extensions }
      : { ...defaultOptions, ...overrides };
  };

  return {
    toProblemDetails(input, overrides) {
      return toProblemDetails(input, mergeOpts(overrides));
    },
    toProblemDetailsResponse(input, overrides) {
      const merged = mergeOpts(overrides);
      const headers = mergeHeaders(defaultOptions.headers, overrides?.headers);
      const problem = toProblemDetails(input, merged);
      return new Response(JSON.stringify(problem), {
        status: problem.status,
        headers,
      });
    },
  };
}
