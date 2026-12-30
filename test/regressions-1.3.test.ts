import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { formatCliError } from '../src/cli.js';
import { toProblemDetails } from '../src/http.js';
import {
  createFormatter,
  fromError,
  fromResult,
  type MessageBuilderOptions,
  mergeValidationErrors,
  toFieldErrors,
  toFirstFieldError,
  toNestedErrors,
  type ValiIssueLike,
} from '../src/index.js';

const objectUnion = v.union([v.object({ a: v.string() }), v.object({ b: v.number() })]);

function fail(schema: v.GenericSchema, input: unknown) {
  const result = v.safeParse(schema, input);
  if (result.success) throw new Error('expected a failure');
  return result;
}

describe('nested union paths', () => {
  it('reports a primitive union under its own field', () => {
    const res = fail(v.object({ x: v.union([v.string(), v.number()]) }), { x: true });
    const message = 'Invalid type: Expected (string | number) but received boolean';
    expect(fromResult(res).message).toBe(`Validation error: ${message} at "x"`);
    expect(toFieldErrors(res)).toEqual({ x: [message] });
    expect(toNestedErrors(res)).toEqual({ x: { _errors: [message] } });
    expect(toProblemDetails(res).errors.map((e) => e.pointer)).toEqual(['/x']);
    expect(formatCliError(res, { colors: false })).toContain('x: Invalid type');
  });

  it('keeps the full path through arrays, records, and nested unions', () => {
    expect(
      Object.keys(toFieldErrors(fail(v.object({ l: v.array(objectUnion) }), { l: [{}] }))),
    ).toEqual(['l[0].a', 'l[0].b']);
    expect(
      Object.keys(toFieldErrors(fail(v.record(v.string(), objectUnion), { 'k-1': {} }))),
    ).toEqual(['["k-1"].a', '["k-1"].b']);

    const deep = v.object({
      outer: v.union([
        v.object({ inner: objectUnion, z: v.string() }),
        v.object({ other: v.string() }),
      ]),
    });
    expect(Object.keys(toFieldErrors(fail(deep, { outer: { inner: {} } }))).sort()).toEqual([
      'outer.inner.a',
      'outer.inner.b',
      'outer.other',
      'outer.z',
    ]);
  });

  it('is not confused when a child key repeats the parent key', () => {
    const schema = v.object({
      a: v.union([v.object({ a: v.string() }), v.object({ b: v.string() })]),
    });
    expect(Object.keys(toFieldErrors(fail(schema, { a: {} })))).toEqual(['a.a', 'a.b']);
  });

  it('keeps already absolute child paths on hand-built issues', () => {
    const at = (...keys: string[]) =>
      keys.map((key) => ({
        type: 'object',
        origin: 'value' as const,
        input: undefined,
        key,
        value: undefined,
      }));
    const leaf = (path: ReturnType<typeof at>): ValiIssueLike => ({
      kind: 'validation',
      type: 'check',
      input: 1,
      expected: null,
      received: '1',
      message: 'nope',
      path,
    });
    const issue: ValiIssueLike = {
      ...leaf(at('u')),
      type: 'union',
      issues: [leaf(at('u', 'a')), leaf(at('b'))],
    };
    expect(Object.keys(toFieldErrors([issue]))).toEqual(['u.a', 'u.b']);
  });

  it('prefixes merged sources and never mutates the original issues', () => {
    const res = fail(v.object({ x: objectUnion }), { x: {} });
    const before = res.issues[0].issues?.map((i) => i.path?.length);
    const merged = mergeValidationErrors({ body: res });
    expect(Object.keys(merged?.toFieldErrors() ?? {})).toEqual(['body.x.a', 'body.x.b']);
    expect(fromResult(res).details).toBe(res.issues);
    expect(res.issues[0].issues?.map((i) => i.path?.length)).toEqual(before);
  });
});

describe('redactPaths privacy', () => {
  const schema = v.object({
    auth: v.union([
      v.object({ pw: v.pipe(v.string(), v.email()) }),
      v.object({ pw: v.pipe(v.string(), v.uuid()) }),
    ]),
  });

  it.each([['auth.pw'], ['auth.*'], ['**.pw']])('hides nested union values for %s', (rule) => {
    const res = fail(schema, { auth: { pw: 'SECRET' } });
    const opts = { includeReceived: true, redactPaths: [rule] };
    const outputs = [
      fromResult(res, opts).message,
      toFieldErrors(res, opts),
      toNestedErrors(res, opts),
      toProblemDetails(res, opts),
      formatCliError(res, { ...opts, colors: false }),
    ];
    expect(JSON.stringify(outputs)).not.toContain('SECRET');
  });

  it.each([[/token/g], [/token/y], [/token/gi]])('is stable across calls for %s', (rule) => {
    const res = fail(v.object({ token: v.pipe(v.string(), v.email()) }), { token: 'SECRET' });
    for (let i = 0; i < 4; i++) {
      expect(fromResult(res, { includeReceived: true, redactPaths: [rule] }).message).toBe(
        'Validation error: Invalid email at "token"',
      );
    }
  });
});

describe('root key collisions', () => {
  it('keeps both root errors and errors of a field named like rootKey', () => {
    const merged = mergeValidationErrors([
      fail(v.string(), 1),
      fail(v.object({ _root: v.string() }), { _root: true }),
    ]);
    if (!merged) throw new Error('expected errors');
    expect(toFieldErrors(merged)).toEqual({
      _root: [
        'Invalid type: Expected string but received number',
        'Invalid type: Expected string but received boolean',
      ],
    });
    expect(toFirstFieldError(merged)._root).toContain('received number');
  });
});

describe('messageBuilder: undefined', () => {
  it('falls back to the default message', () => {
    const res = fail(v.string(), 1);
    const expected = 'Validation error: Invalid type: Expected string but received number';
    const options = { messageBuilder: undefined } as unknown as MessageBuilderOptions;
    expect(fromResult(res, options).message).toBe(expected);
    expect(fromError(new v.ValiError(res.issues), options).message).toBe(expected);
    expect(createFormatter(options).fromResult(res).message).toBe(expected);
    expect(createFormatter({ prefix: 'API' }).fromResult(res, options).message).toBe(
      expected.replace('Validation error', 'API'),
    );
  });
});

describe('terminal escape injection', () => {
  const ESC = '\u001b';

  it('escapes control characters from user-controlled keys and received values', () => {
    const key = `evil${ESC}[2J\nkey`;
    const byKey = fail(v.record(v.string(), v.number()), { [key]: 'x' });
    const out = formatCliError(byKey, { colors: false });
    expect(out).not.toContain(ESC);
    expect(out.split('\n')).toHaveLength(2);
    expect(out).toContain('evil\\u001b[2J\\u000akey');

    const byValue = fail(v.object({ e: v.pipe(v.string(), v.email()) }), { e: `x${ESC}[31m` });
    expect(formatCliError(byValue, { colors: false, includeReceived: true })).not.toContain(ESC);
  });

  it('keeps styling written by the developer', () => {
    const styled = `${ESC}[1mbold${ESC}[0m`;
    const res = fail(
      v.pipe(
        v.string(),
        v.check(() => false, styled),
      ),
      'a',
    );
    expect(formatCliError(res, { colors: false })).toContain(styled);
  });
});
