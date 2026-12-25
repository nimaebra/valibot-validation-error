import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { fromIssues, fromResult } from '../src/index.js';
import type { ValiIssueLike } from '../src/index.js';

describe('sub-issues (union / variant / intersect)', () => {
  it('keeps parent issue cleanly for simple primitive unions in smart mode', () => {
    const Schema = v.union([v.string(), v.number()]);
    const res = v.safeParse(Schema, null);
    expect(fromResult(res)?.message).toBe(
      'Validation error: Invalid type: Expected (string | number) but received null',
    );
  });

  it('formats complex object unions using unionSeparator in smart mode', () => {
    const Schema = v.union([v.object({ a: v.string() }), v.object({ b: v.number() })]);
    const res = v.safeParse(Schema, { a: 1 });
    expect(fromResult(res)?.message).toBe(
      'Validation error: Invalid type: Expected string but received number at "a" or Invalid key: Expected "b" but received undefined at "b"',
    );
  });

  it('supports unionStrategy: parent and flatten', () => {
    const Schema = v.union([v.object({ a: v.string() }), v.object({ b: v.number() })]);
    const res = v.safeParse(Schema, { a: 1 });

    expect(fromResult(res, { unionStrategy: 'parent' })?.message).toBe(
      'Validation error: Invalid type: Expected Object but received Object',
    );
    expect(fromResult(res, { unionStrategy: 'flatten' })?.message).toBe(
      'Validation error: Invalid type: Expected string but received number at "a"; Invalid key: Expected "b" but received undefined at "b"',
    );
  });

  it('handles v.variant discriminator and branch failures cleanly', () => {
    const WebhookSchema = v.variant('type', [
      v.object({ type: v.literal('created'), id: v.string() }),
      v.object({ type: v.literal('deleted'), id: v.number() }),
    ]);

    const badDisc = v.safeParse(WebhookSchema, { type: 'updated' });
    expect(fromResult(badDisc)?.message).toBe(
      'Validation error: Invalid type: Expected ("created" | "deleted") but received string at "type"',
    );

    const badField = v.safeParse(WebhookSchema, { type: 'created', id: 123 });
    expect(fromResult(badField)?.message).toBe(
      'Validation error: Invalid type: Expected string but received number at "id"',
    );
  });

  it('expands v.intersect failures as sibling issues', () => {
    const Schema = v.intersect([v.object({ a: v.string() }), v.object({ b: v.number() })]);
    const res = v.safeParse(Schema, { a: 1, b: 'bad' });
    expect(fromResult(res)?.message).toBe(
      'Validation error: Invalid type: Expected string but received number at "a"; Invalid type: Expected number but received string at "b"',
    );
  });

  it('handles async unionAsync / variantAsync / intersectAsync identically', async () => {
    const AsyncUnion = v.unionAsync([
      v.objectAsync({ x: v.string() }),
      v.objectAsync({ y: v.number() }),
    ]);
    const res = await v.safeParseAsync(AsyncUnion, { x: 42 });
    expect(fromResult(res)?.message).toBe(
      'Validation error: Invalid type: Expected string but received number at "x" or Invalid key: Expected "y" but received undefined at "y"',
    );
  });

  it('handles synthetic intersect_async sub-issues and guards against cyclic sub-issues', () => {
    const cyclic: {
      kind: 'schema';
      type: 'union';
      input: unknown;
      expected: null;
      received: 'Object';
      message: 'cyclic union';
      issues?: ValiIssueLike[];
    } = {
      kind: 'schema',
      type: 'union',
      input: {},
      expected: null,
      received: 'Object',
      message: 'cyclic union',
    };
    cyclic.issues = [cyclic];

    expect(fromIssues([cyclic]).message).toBe('Validation error: Cyclic union');

    const intersectIssue: ValiIssueLike = {
      kind: 'schema',
      type: 'intersect_async',
      input: {},
      expected: null,
      received: 'Object',
      message: 'intersect failed',
      issues: [
        {
          kind: 'validation',
          type: 'check',
          input: 'a',
          expected: null,
          received: '"a"',
          message: 'first rule failed',
        },
        {
          kind: 'validation',
          type: 'check',
          input: 'b',
          expected: null,
          received: '"b"',
          message: 'second rule failed',
        },
      ],
    };

    expect(fromIssues([intersectIssue]).message).toBe(
      'Validation error: First rule failed; Second rule failed',
    );
  });

  it('respects maxUnionDepth, deduplicates identical union branches, and handles nested variants', () => {
    const inner: ValiIssueLike = {
      kind: 'schema',
      type: 'union',
      input: {},
      expected: 'Object',
      received: 'Object',
      message: 'inner union',
      issues: [
        {
          kind: 'validation',
          type: 'check',
          input: 1,
          expected: null,
          received: '1',
          message: 'deep leaf',
        },
      ],
    };
    const outer: ValiIssueLike = {
      kind: 'schema',
      type: 'union',
      input: {},
      expected: 'Object',
      received: 'Object',
      message: 'outer union',
      issues: [inner, inner],
    };

    expect(fromIssues([outer], { maxUnionDepth: 1 }).message).toBe('Validation error: Inner union');
    expect(fromIssues([outer], { deduplicate: true }).message).toBe('Validation error: Deep leaf');
    expect(fromIssues([outer], { deduplicate: false }).message).toBe(
      'Validation error: Deep leaf or Deep leaf',
    );

    const NestedVariant = v.object({
      event: v.variant('kind', [
        v.object({ kind: v.literal('click'), x: v.number() }),
        v.object({ kind: v.literal('key'), code: v.string() }),
      ]),
    });
    const variantRes = v.safeParse(NestedVariant, { event: { kind: 'click', x: 'bad' } });
    expect(fromResult(variantRes)?.message).toBe(
      'Validation error: Invalid type: Expected number but received string at "event.x"',
    );

    const transformIssue: ValiIssueLike = {
      kind: 'transformation',
      type: 'transform',
      input: 'abc',
      expected: null,
      received: '"abc"',
      message: 'transform failed',
    };
    expect(fromIssues([transformIssue]).message).toBe('Validation error: Transform failed');
  });
});
