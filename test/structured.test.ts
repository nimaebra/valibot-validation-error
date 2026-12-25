import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { fromIssues, fromResult, toArray, toFieldErrors, toFlat } from '../src/index.js';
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
  });
});
