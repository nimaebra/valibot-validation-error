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

/**
 * Valibot reports sub-issue paths relative to the union that owns them. Returns a copy of
 * `child` with the absolute path, or `child` itself when its path is already absolute.
 */
function withParentPath(child: ValiIssueLike, parent: ValiIssueLike): ValiIssueLike {
  const base = parent.path;
  if (!base?.length) return child;
  const path = child.path ?? [];
  // Relative paths start inside the value the union validated. Issues without that identity
  // (hand-built or cloned) count as absolute when they repeat the parent path.
  const container = path[0]?.input;
  if (
    (!container || container !== parent.input) &&
    base.every((item, i) => path[i]?.key === item.key && path[i]?.type === item.type)
  ) {
    return child;
  }
  return { ...child, path: [...base, ...path] };
}

function isSimpleSchemaUnion(parent: ValiIssueLike): boolean {
  const children = parent.issues;
  if (!children || children.length === 0 || parent.expected === null) {
    return false;
  }
  for (let i = 0; i < children.length; i++) {
    const child = children[i];
    if (
      child?.kind !== 'schema' ||
      (child.issues && child.issues.length > 0) ||
      (withParentPath(child, parent).path?.length ?? 0) !== (parent.path?.length ?? 0)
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
  parent?: ValiIssueLike,
): ExpandedIssueNode[] {
  const result: ExpandedIssueNode[] = [];

  for (let i = 0; i < issues.length; i++) {
    const source = issues[i];
    if (!source) continue;
    const issue = parent ? withParentPath(source, parent) : source;

    const children = issue.issues;
    if (!children || children.length === 0 || depth >= maxDepth || seen.has(source)) {
      result.push({ kind: 'leaf', issue });
      continue;
    }

    const isUnion = UNION_TYPES.has(issue.type);
    if (INTERSECT_TYPES.has(issue.type) || (isUnion && strategy === 'flatten')) {
      seen.add(source);
      const expanded = expandIssues(children, strategy, maxDepth, depth + 1, seen, issue);
      seen.delete(source);
      for (const node of expanded) result.push(node);
      continue;
    }

    if (isUnion) {
      if (strategy === 'parent') {
        result.push({ kind: 'leaf', issue });
        continue;
      }

      // smart strategy
      if (isSimpleSchemaUnion(issue)) {
        result.push({ kind: 'leaf', issue });
        continue;
      }

      seen.add(source);
      const branches: ExpandedIssueNode[][] = [];
      for (let j = 0; j < children.length; j++) {
        const child = children[j];
        if (!child) continue;
        branches.push(expandIssues([child], strategy, maxDepth, depth + 1, seen, issue));
      }
      seen.delete(source);
      result.push({ kind: 'union', parent: issue, branches });
      continue;
    }

    result.push({ kind: 'leaf', issue });
  }

  return result;
}
