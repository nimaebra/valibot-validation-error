import type { UnionStrategy, ValiIssueLike } from './types.js';

const INTERSECT_TYPES = new Set(['intersect', 'intersect_async']);
const UNION_TYPES = new Set(['union', 'union_async', 'variant', 'variant_async']);

export type ExpandedIssueNode =
  | { readonly kind: 'leaf'; readonly issue: ValiIssueLike }
  | {
      readonly kind: 'union';
      readonly parent: ValiIssueLike;
      readonly branches: readonly (readonly ExpandedIssueNode[])[];
    };

function isSimpleSchemaUnion(parent: ValiIssueLike): boolean {
  const children = parent.issues;
  if (!children || children.length === 0 || parent.expected === null) {
    return false;
  }
  const parentPathLen = parent.path?.length ?? 0;
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (
      !child ||
      child.kind !== 'schema' ||
      (child.issues && child.issues.length > 0) ||
      (child.path?.length ?? 0) !== parentPathLen
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Expands composite Valibot issues (`intersect`, `union`, `variant` and async variants)
 * into a cycle-safe, depth-bounded tree according to `unionStrategy`.
 */
export function expandIssues(
  issues: readonly ValiIssueLike[],
  strategy: UnionStrategy,
  maxDepth: number,
  depth = 0,
  seen: WeakSet<ValiIssueLike> = new WeakSet(),
): ExpandedIssueNode[] {
  const result: ExpandedIssueNode[] = [];

  for (let i = 0; i < issues.length; i++) {
    const issue = issues[i];
    if (!issue) continue;

    const children = issue.issues;
    if (!children || children.length === 0 || depth >= maxDepth || seen.has(issue)) {
      result.push({ kind: 'leaf', issue });
      continue;
    }

    if (INTERSECT_TYPES.has(issue.type)) {
      seen.add(issue);
      const expanded = expandIssues(children, strategy, maxDepth, depth + 1, seen);
      seen.delete(issue);
      for (let j = 0; j < expanded.length; j++) {
        const node = expanded[j];
        if (node) result.push(node);
      }
      continue;
    }

    if (UNION_TYPES.has(issue.type)) {
      if (strategy === 'parent') {
        result.push({ kind: 'leaf', issue });
        continue;
      }

      if (strategy === 'flatten') {
        seen.add(issue);
        const expanded = expandIssues(children, strategy, maxDepth, depth + 1, seen);
        seen.delete(issue);
        for (let j = 0; j < expanded.length; j++) {
          const node = expanded[j];
          if (node) result.push(node);
        }
        continue;
      }

      // smart strategy
      if (isSimpleSchemaUnion(issue)) {
        result.push({ kind: 'leaf', issue });
        continue;
      }

      seen.add(issue);
      const branches: ExpandedIssueNode[][] = [];
      for (let j = 0; j < children.length; j++) {
        const child = children[j];
        if (!child) continue;
        branches.push(expandIssues([child], strategy, maxDepth, depth + 1, seen));
      }
      seen.delete(issue);
      result.push({ kind: 'union', parent: issue, branches });
      continue;
    }

    result.push({ kind: 'leaf', issue });
  }

  return result;
}
