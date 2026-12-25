import type {
  ProblemDetailErrorItem,
  ProblemDetails,
  ProblemDetailsOptions,
  ValidationErrorLikeInput,
} from './http-types.js';
import { createMessageBuilder } from './message-builder.js';
import { formatPath } from './path.js';
import { capitalizeFirst, sanitizeIssueMessage } from './sanitize.js';
import { expandIssues } from './sub-issues.js';
import type { MessageBuilderOptions, ValiErrorLike, ValiIssueLike } from './types.js';

export type {
  ProblemDetailErrorItem,
  ProblemDetails,
  ProblemDetailsOptions,
} from './http-types.js';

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
  const capitalize = options?.capitalize ?? true;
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

  const pushLeaf = (issue: ValiIssueLike): void => {
    const raw = sanitizeIssueMessage(issue, includeReceived);
    const message = capitalize ? capitalizeFirst(raw) : raw;
    errors.push({
      pointer: formatPath(issue.path, 'pointer') ?? '',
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

  const problem: ProblemDetails =
    options?.instance !== undefined
      ? { type, title, status, detail, instance: options.instance, errors }
      : { type, title, status, detail, errors };

  return problem;
}
