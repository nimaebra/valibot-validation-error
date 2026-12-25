import {
  PROBLEM_JSON_CONTENT_TYPE,
  type ProblemDetailErrorItem,
  type ProblemDetails,
  type ProblemDetailsOptions,
  type ProblemDetailsResponseOptions,
  type ValidationErrorLikeInput,
} from './http-types.js';
import { createMessageBuilder } from './message-builder.js';
import { formatPath } from './path.js';
import { capitalizeFirst, sanitizeIssueMessage, shouldRedactPath } from './sanitize.js';
import { defineSafeProp } from './structured.js';
import { expandIssues } from './sub-issues.js';
import type { MessageBuilderOptions, ValiErrorLike, ValiIssueLike } from './types.js';

export {
  PROBLEM_JSON_CONTENT_TYPE,
  type ProblemDetailErrorItem,
  type ProblemDetails,
  type ProblemDetailsOptions,
  type ProblemDetailsResponseOptions,
} from './http-types.js';

const RESERVED_PROBLEM_KEYS = new Set(['type', 'title', 'status', 'detail', 'instance', 'errors']);

function extractIssues(
  input: ValidationErrorLikeInput | ValiErrorLike | readonly ValiIssueLike[],
): readonly ValiIssueLike[] {
  if (Array.isArray(input)) {
    return input;
  }
  if ('details' in input && Array.isArray(input.details)) {
    return input.details;
  }
  return (input as ValiErrorLike).issues;
}

/**
 * Converts a `ValidationError`, `ValiError`, or raw Valibot `issues` array into an
 * RFC 9457 / RFC 7807 Problem Details JSON object using RFC 6901 JSON Pointers.
 */
export function toProblemDetails(
  input: ValidationErrorLikeInput | ValiErrorLike | readonly ValiIssueLike[],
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
 * with `Content-Type: application/problem+json; charset=utf-8`.
 */
export function toProblemDetailsResponse(
  input: ValidationErrorLikeInput | ValiErrorLike | readonly ValiIssueLike[],
  options?: ProblemDetailsResponseOptions,
): Response {
  const problem = toProblemDetails(input, options);
  const headers: Record<string, string> = {
    'content-type': `${PROBLEM_JSON_CONTENT_TYPE}; charset=utf-8`,
    ...options?.headers,
  };
  return new Response(JSON.stringify(problem), {
    status: problem.status,
    headers,
  });
}
