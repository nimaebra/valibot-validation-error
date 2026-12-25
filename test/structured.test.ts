import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import {
  fromIssues,
  fromResult,
  toArray,
  toFieldErrors,
  toFirstFieldError,
  toFlat,
  toNestedErrors,
} from '../src/index.js';
import type { ValiIssueLike } from '../src/index.js';

describe('structured outputs', () => {
  const Schema = v.pipe(
    v.object({
      email: v.pipe(v.string(), v.email()),
      profile: v.object({
        age: v.pipe(v.number(), v.minValue(18)),
      }),
    }),
    v.check(() => false, 'Root invariant failed'),
  );

  it('produces toArray, toFlat, and toFieldErrors via both standalone and class methods', () => {
    const res = v.safeParse(Schema, { email: 'secret-bad', profile: { age: 12 } });
    expect(res.success).toBe(false);
    if (res.success) return;

    const err = fromResult(res);
    expect(err).not.toBeNull();
    if (!err) return;

    expect(err.toArray()).toEqual(toArray(res.issues));
    expect(err.toArray()).toEqual([
      'Invalid email at "email"',
      'Invalid value: Expected >=18 but received number at "profile.age"',
      'Root invariant failed',
    ]);

    expect(err.toFlat()).toEqual(toFlat(res.issues));
    expect(err.toFlat()).toEqual({
      root: ['Root invariant failed'],
      nested: {
        email: ['Invalid email'],
        'profile.age': ['Invalid value: Expected >=18 but received number'],
      },
    });

    expect(err.toFieldErrors()).toEqual(toFieldErrors(res.issues));
    expect(err.toFieldErrors()).toEqual({
      _root: ['Root invariant failed'],
      email: ['Invalid email'],
      'profile.age': ['Invalid value: Expected >=18 but received number'],
    });
  });

  it('places root issues in root and under custom rootKey in toFieldErrors', () => {
    const issues: ValiIssueLike[] = [
      {
        kind: 'validation',
        type: 'check',
        input: {},
        expected: null,
        received: 'Object',
        message: 'root error',
      },
      {
        kind: 'validation',
        type: 'email',
        input: 'bad',
        expected: null,
        received: '"bad"',
        message: 'Invalid email: Received "bad"',
        path: [{ type: 'object', origin: 'value', input: {}, key: 'email', value: 'bad' }],
      },
    ];

    const err = fromIssues(issues);
    expect(err.toFlat()).toEqual({
      root: ['Root error'],
      nested: { email: ['Invalid email'] },
    });
    expect(err.toFieldErrors({ rootKey: '$form' })).toEqual({
      $form: ['Root error'],
      email: ['Invalid email'],
    });
  });

  it('serializes safely via toJSON even when original issue.input contains BigInt or circular refs', () => {
    const circular: Record<string, unknown> = { secret: 'token-123' };
    circular.self = circular;

    const issue: ValiIssueLike = {
      kind: 'schema',
      type: 'string',
      input: { big: BigInt(999), circular },
      expected: 'string',
      received: '"super-secret"',
      message: 'Invalid type: Expected string but received "super-secret"',
      requirement: () => true,
      path: [{ type: 'object', origin: 'value', input: {}, key: 'token', value: 'super-secret' }],
    };

    const err = fromIssues([issue]);
    const json = JSON.parse(JSON.stringify(err));

    expect(json).toEqual({
      name: 'ValibotValidationError',
      message: 'Validation error: Invalid type: Expected string but received Object at "token"',
      details: [
        {
          path: 'token',
          message: 'Invalid type: Expected string but received Object',
          kind: 'schema',
          type: 'string',
          expected: 'string',
        },
      ],
    });
    expect(JSON.stringify(err)).not.toContain('super-secret');
    expect(JSON.stringify(err)).not.toContain('token-123');

    const withReceived = err.toJSON({ includeReceived: true });
    expect(withReceived.details[0]?.received).toBe('"super-secret"');
    expect(err.toJSON({ pathFormat: 'pointer' }).details[0]?.path).toBe('/token');
    expect(err.toJSON({ formatPath: () => 'custom.path' }).details[0]?.path).toBe('custom.path');
  });

  it('handles empty inputs, union grouping, and formatting options in toFlat / toFieldErrors', () => {
    expect(toFlat([])).toEqual({ root: [], nested: {} });
    expect(toFieldErrors([])).toEqual({});

    const sameKeyUnion: ValiIssueLike = {
      kind: 'schema',
      type: 'union',
      input: null,
      expected: 'Object',
      received: 'Object',
      message: 'union failed',
      path: [{ type: 'object', origin: 'value', input: {}, key: 'id', value: null }],
      issues: [
        {
          kind: 'validation',
          type: 'min_length',
          input: 'a',
          expected: '>=3',
          received: '1',
          message: 'too short',
          path: [{ type: 'object', origin: 'value', input: {}, key: 'id', value: 'a' }],
        },
        {
          kind: 'validation',
          type: 'uuid',
          input: 'a',
          expected: null,
          received: '"a"',
          message: 'invalid uuid',
          path: [{ type: 'object', origin: 'value', input: {}, key: 'id', value: 'a' }],
        },
      ],
    };
    expect(toFlat([sameKeyUnion], { capitalize: false })).toEqual({
      root: [],
      nested: { id: ['too short or invalid uuid'] },
    });

    const diffKeyUnion = v.union([v.object({ a: v.string() }), v.object({ b: v.number() })]);
    const diffRes = v.safeParse(diffKeyUnion, { a: 1 });
    expect(diffRes.success).toBe(false);
    if (!diffRes.success) {
      expect(toFieldErrors(diffRes.issues, { pathFormat: 'pointer' })).toEqual({
        '/a': ['Invalid type: Expected string but received number'],
        '/b': ['Invalid key: Expected "b" but received undefined'],
      });
    }

    const dupes: ValiIssueLike[] = [
      {
        kind: 'validation',
        type: 'check',
        input: 1,
        expected: null,
        received: '1',
        message: 'same',
      },
      {
        kind: 'validation',
        type: 'check',
        input: 1,
        expected: null,
        received: '1',
        message: 'same',
      },
    ];
    expect(toFlat(dupes, { deduplicate: false }).root).toEqual(['Same', 'Same']);
    expect(toFlat(dupes, { deduplicate: true }).root).toEqual(['Same']);
  });

  it('produces toFirstFieldError and toNestedErrors including container + child errors', () => {
    const OrderSchema = v.pipe(
      v.object({
        email: v.pipe(v.string(), v.email(), v.minLength(12)),
        items: v.pipe(
          v.array(v.object({ sku: v.pipe(v.string(), v.minLength(4)) })),
          v.minLength(2),
        ),
      }),
      v.check(() => false, 'Order total mismatch'),
    );

    const res = v.safeParse(OrderSchema, {
      email: 'a@b',
      items: [{ sku: 'x' }],
    });
    expect(res.success).toBe(false);
    if (res.success) return;

    const first = toFirstFieldError(res.issues, { rootKey: '$root' });
    expect(first).toEqual({
      email: 'Invalid email',
      items: 'Invalid length: Expected >=2 but received 1',
      'items[0].sku': 'Invalid length: Expected >=4 but received 1',
      $root: 'Order total mismatch',
    });

    const nested = toNestedErrors(res.issues);
    expect(nested).toEqual({
      _errors: ['Order total mismatch'],
      email: {
        _errors: ['Invalid email', 'Invalid length: Expected >=12 but received 3'],
      },
      items: {
        _errors: ['Invalid length: Expected >=2 but received 1'],
        '0': {
          sku: {
            _errors: ['Invalid length: Expected >=4 but received 1'],
          },
        },
      },
    });

    expect(toNestedErrors(res.issues, { errorsKey: 'messages' })).toMatchObject({
      messages: ['Order total mismatch'],
      email: {
        messages: ['Invalid email', 'Invalid length: Expected >=12 but received 3'],
      },
    });

    expect(toFirstFieldError([])).toEqual({});
    expect(toNestedErrors([])).toEqual({});
  });

  it('prevents prototype pollution for dangerous keys like __proto__, constructor, prototype', () => {
    const dangerousKeys = ['__proto__', 'constructor', 'prototype', 'toString', 'hasOwnProperty'];
    const issues: ValiIssueLike[] = dangerousKeys.map((key) => ({
      kind: 'schema',
      type: 'string',
      input: 123,
      expected: 'string',
      received: '123',
      message: `Bad ${key}`,
      path: [{ type: 'object', origin: 'value', input: {}, key, value: 123 }],
    }));

    const flat = toFlat(issues);
    const fields = toFieldErrors(issues);
    const first = toFirstFieldError(issues);
    const nested = toNestedErrors(issues);

    for (const key of dangerousKeys) {
      expect(Object.prototype.hasOwnProperty.call(flat.nested, key)).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(fields, key)).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(first, key)).toBe(true);
      expect(Object.prototype.hasOwnProperty.call(nested, key)).toBe(true);
      expect(fields[key]).toEqual([`Bad ${key}`]);
      expect(first[key]).toBe(`Bad ${key}`);
      expect((nested[key] as { _errors?: string[] })._errors).toEqual([`Bad ${key}`]);
    }
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(flat.nested)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(fields)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(nested)).toBe(Object.prototype);
  });
});
