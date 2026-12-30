import * as fc from 'fast-check';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { formatCliError } from '../src/cli.js';
import { toProblemDetails } from '../src/http.js';
import { fromResult, toFieldErrors, toNestedErrors } from '../src/index.js';

const SECRET = 'S3CRET-VALUE';

interface Case {
  schema: v.GenericSchema;
  input: unknown;
}

const key = fc.oneof(
  fc.constantFrom(
    'a',
    'b',
    'id',
    '__proto__',
    'constructor',
    '',
    'x.y',
    'a/b',
    '~',
    '["q"]',
    'é\n',
  ),
  fc.string({ maxLength: 6 }),
);

const leaf = fc.constantFrom<Case>(
  { schema: v.pipe(v.string(), v.email()), input: SECRET },
  { schema: v.pipe(v.string(), v.uuid()), input: SECRET },
  { schema: v.number(), input: SECRET },
  { schema: v.literal('ok'), input: SECRET },
  { schema: v.picklist(['x', 'y']), input: SECRET },
  { schema: v.union([v.number(), v.boolean()]), input: SECRET },
  { schema: v.union([v.pipe(v.string(), v.email()), v.pipe(v.string(), v.url())]), input: SECRET },
);

/** Random schema trees whose input fails only at leaves holding the secret. */
const { node } = fc.letrec<{ node: Case }>((tie) => ({
  node: fc.oneof(
    { maxDepth: 5, withCrossShrink: true },
    leaf,
    fc.tuple(key, tie('node')).map(([k, c]) => ({
      schema: v.record(v.string(), c.schema),
      input: Object.fromEntries([[k, c.input]]),
    })),
    fc
      .tuple(
        key.filter((k) => k !== '__proto__'),
        tie('node'),
      )
      .map(([k, c]) => ({ schema: v.object({ [k]: c.schema }), input: { [k]: c.input } })),
    tie('node').map((c) => ({ schema: v.array(c.schema), input: [c.input] })),
    tie('node').map((c) => ({
      schema: v.map(v.string(), c.schema),
      input: new Map([['m', c.input]]),
    })),
    tie('node').map((c) => ({ schema: v.union([c.schema, c.schema]), input: c.input })),
    tie('node').map((c) => ({ schema: v.intersect([c.schema, c.schema]), input: c.input })),
  ),
}));

function fail({ schema, input }: Case) {
  const result = v.safeParse(schema, input);
  // Valibot skips keys such as __proto__ in records, so a few cases are valid.
  fc.pre(!result.success);
  if (result.success) throw new Error('unreachable');
  return result;
}

function resolvePointer(input: unknown, pointer: string): unknown {
  let current = input;
  for (const raw of pointer.split('/').slice(1)) {
    const part = raw.replaceAll('~1', '/').replaceAll('~0', '~');
    current =
      current instanceof Map ? current.get(part) : (current as Record<string, unknown>)[part];
  }
  return current;
}

function countBuckets(tree: unknown): number {
  if (Array.isArray(tree)) return 1;
  return Object.values(tree as object).reduce<number>((sum, child) => sum + countBuckets(child), 0);
}

describe('output invariants', () => {
  it('never prints received input by default', async () => {
    await fc.assert(
      fc.property(node, (c) => {
        const result = fail(c);
        const outputs = [
          fromResult(result).message,
          fromResult(result, { unionStrategy: 'flatten' }).message,
          fromResult(result, { unionStrategy: 'parent' }).message,
          fromResult(result).toJSON(),
          toFieldErrors(result),
          toNestedErrors(result),
          toProblemDetails(result),
          formatCliError(result, { showMetadata: true }),
        ];
        expect(JSON.stringify(outputs)).not.toContain(SECRET);
      }),
      { numRuns: 500 },
    );
  });

  it('points at the failing value, and all outputs agree on where that is', async () => {
    await fc.assert(
      fc.property(node, (c) => {
        const result = fail(c);
        const { errors } = toProblemDetails(result);
        const pointers = new Set(errors.map((e) => e.pointer));
        for (const { pointer, type } of errors) {
          // Valibot reports values it cannot merge on the intersect container itself.
          if (type !== 'intersect') expect(resolvePointer(c.input, pointer)).toBe(SECRET);
        }
        const fields = Object.keys(toFieldErrors(result, { pathFormat: 'pointer', rootKey: '' }));
        expect(new Set(fields)).toEqual(pointers);
        expect(countBuckets(toNestedErrors(result))).toBe(pointers.size);
      }),
      { numRuns: 500 },
    );
  });

  it('never mutates issues, even when they are frozen', async () => {
    await fc.assert(
      fc.property(node, (c) => {
        const result = fail(c);
        const freeze = (issues: readonly v.BaseIssue<unknown>[]): void => {
          for (const issue of issues) {
            if (issue.path) Object.freeze(issue.path);
            if (issue.issues) freeze(issue.issues);
            Object.freeze(issue);
          }
          Object.freeze(issues);
        };
        freeze(result.issues);
        fromResult(result);
        toFieldErrors(result);
        toNestedErrors(result);
        formatCliError(result);
      }),
      { numRuns: 200 },
    );
  });
});

describe('limits', () => {
  it('formats thousands of issues', () => {
    const result = v.safeParse(v.array(v.number()), Array(5000).fill('x'));
    expect(Object.keys(toFieldErrors(result))).toHaveLength(5000);
    if (!result.success) expect(fromResult(result).message).toContain('...and 4901 more issues');
  });

  it('stops expanding deeply nested unions at maxUnionDepth', () => {
    let schema: v.GenericSchema = v.number();
    let input: unknown = SECRET;
    for (let i = 0; i < 10; i++) {
      schema = v.union([v.object({ k: schema }), v.object({ k: schema, z: v.number() })]);
      input = { k: input };
    }
    const fields = toFieldErrors(v.safeParse(schema, input), { maxUnionDepth: 3 });
    expect(Object.keys(fields)).toEqual(['k.k.k', 'k.k.z', 'k.z', 'z']);
    expect(JSON.stringify(fields)).not.toContain(SECRET);
  });
});

describe('async schemas', () => {
  it.each([
    [
      'unionAsync',
      v.unionAsync([v.objectAsync({ a: v.string() }), v.objectAsync({ b: v.string() })]),
    ],
    [
      'intersectAsync',
      v.intersectAsync([v.objectAsync({ a: v.string() }), v.objectAsync({ b: v.string() })]),
    ],
  ])('keeps parent paths for nested %s', async (_name, schema) => {
    const result = await v.safeParseAsync(v.objectAsync({ p: schema }), { p: {} });
    expect(Object.keys(toFieldErrors(result))).toEqual(['p.a', 'p.b']);
  });
});
