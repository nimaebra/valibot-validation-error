import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import {
  assertValid,
  fromError,
  fromIssues,
  fromResult,
  fromValiError,
  fromValiIssue,
  isValidationError,
  mergeValidationErrors,
  toValidationError,
  unwrapResult,
  ValidationError,
} from '../src/index.js';

const UserSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  addresses: v.array(
    v.object({
      zip: v.pipe(v.string(), v.minLength(5)),
    }),
  ),
});

describe('converters', () => {
  it('converts a ValiError via fromValiError and preserves details and cause', () => {
    let caught: unknown;
    try {
      v.parse(UserSchema, { email: 'not-an-email', addresses: [{ zip: '12' }] });
    } catch (err) {
      caught = err;
    }

    expect(v.isValiError(caught)).toBe(true);
    const err = fromValiError(caught as v.ValiError<typeof UserSchema>);

    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(ValidationError);
    expect(err.name).toBe('ValibotValidationError');
    expect(err.cause).toBe(caught);
    expect(err.details).toHaveLength(2);
    expect(err.toString()).toBe(err.message);
    expect(err.message).toBe(
      'Validation error: Invalid email at "email"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"',
    );
  });

  it('converts a single issue via fromValiIssue', () => {
    const res = v.safeParse(UserSchema, { email: 'bad', addresses: [] });
    expect(res.success).toBe(false);
    if (res.success) return;

    const err = fromValiIssue(res.issues[0]);
    expect(err.details).toEqual([res.issues[0]]);
    expect(err.message).toBe('Validation error: Invalid email at "email"');
  });

  it('handles empty issues array cleanly without dangling separator', () => {
    const err = fromIssues([]);
    expect(err.details).toEqual([]);
    expect(err.message).toBe('Validation error');

    const noPrefix = fromIssues([], { prefix: null });
    expect(noPrefix.message).toBe('');
  });

  it('converts safeParse results via fromResult (success -> null, failure -> ValidationError)', () => {
    const ok = v.safeParse(UserSchema, {
      email: 'alice@example.com',
      addresses: [{ zip: '12345' }],
    });
    expect(fromResult(ok)).toBeNull();

    const fail = v.safeParse(UserSchema, { email: 'bad', addresses: [{ zip: '12' }] });
    const err = fromResult(fail, { prefix: 'Invalid payload' });
    expect(err).toBeInstanceOf(ValidationError);
    expect(err?.message).toBe(
      'Invalid payload: Invalid email at "email"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"',
    );
  });

  it('supports async safeParseAsync results', async () => {
    const AsyncSchema = v.objectAsync({
      code: v.pipeAsync(
        v.string(),
        v.checkAsync(async (val) => val === 'OK', 'Code must be OK'),
      ),
    });

    const fail = await v.safeParseAsync(AsyncSchema, { code: 'NO' });
    const err = fromResult(fail);
    expect(err?.message).toBe('Validation error: Code must be OK at "code"');
  });

  it('handles all fromError dispatch branches safely', () => {
    // 1. Existing ValidationError instance is returned as-is
    const existing = new ValidationError('already converted');
    expect(fromError(existing)).toBe(existing);

    // 2. ValiError
    let valiErr: unknown;
    try {
      v.parse(v.string(), 42);
    } catch (e) {
      valiErr = e;
    }
    const converted = fromError(valiErr);
    expect(isValidationError(converted)).toBe(true);
    expect(converted.cause).toBe(valiErr);
    expect(converted.message).toBe(
      'Validation error: Invalid type: Expected string but received number',
    );

    // 3. Regular Error
    const native = new TypeError('boom');
    const fromNative = fromError(native);
    expect(fromNative.message).toBe('boom');
    expect(fromNative.cause).toBe(native);

    // 4. Empty Error message falls back
    const emptyErr = new Error('');
    expect(fromError(emptyErr, { fallbackMessage: 'Empty boom' }).message).toBe('Empty boom');

    // 5. String and unknown primitives
    expect(fromError('plain failure').message).toBe('plain failure');
    expect(fromError(null).message).toBe('Unknown validation error');
    expect(fromError({ weird: true }, { fallbackMessage: 'Fallback' }).message).toBe('Fallback');
  });

  it('works in promise .catch pipelines with toValidationError', async () => {
    const AsyncSchema = v.pipeAsync(v.string(), v.minLength(4));
    await expect(
      v.parseAsync(AsyncSchema, 'ab').catch((err) => {
        throw toValidationError({ prefix: 'Rejected' })(err);
      }),
    ).rejects.toMatchObject({
      name: 'ValibotValidationError',
      message: 'Rejected: Invalid length: Expected >=4 but received 2',
    });
  });

  it('supports custom messageBuilder override', () => {
    const res = v.safeParse(UserSchema, { email: 'bad', addresses: [] });
    if (res.success) return;

    const err = fromIssues(res.issues, {
      messageBuilder: (issues) => `${issues.length} issue(s) found`,
    });
    expect(err.message).toBe('1 issue(s) found');
  });

  it('handles direct ValidationError construction, diverse fromError inputs, and default toValidationError', () => {
    const bare = new ValidationError('bare message');
    expect(bare.details).toEqual([]);
    expect(bare.cause).toBeUndefined();
    expect(bare.toString()).toBe('bare message');

    expect(fromError(123).message).toBe('Unknown validation error');
    expect(fromError(false).message).toBe('Unknown validation error');
    expect(fromError(undefined).message).toBe('Unknown validation error');
    expect(fromError('').message).toBe('Unknown validation error');

    class CustomError extends Error {}
    const custom = new CustomError('custom boom');
    const wrapped = fromError(custom);
    expect(wrapped.message).toBe('custom boom');
    expect(wrapped.cause).toBe(custom);

    const like = { name: 'ValibotValidationError', message: 'cross', details: [] };
    expect(fromError(like).details).toEqual([]);
    expect(fromError(like).cause).toBe(like);

    const valiRes = v.safeParse(v.pipe(v.string(), v.email()), 'bad@');
    expect(valiRes.success).toBe(false);
    if (!valiRes.success) {
      const ve = new v.ValiError(valiRes.issues);
      expect(fromValiError(ve, { prefix: 'Oops', includeReceived: true }).message).toBe(
        'Oops: Invalid email: Received "bad@"',
      );
      expect(fromValiError(ve, { messageBuilder: () => 'custom' }).message).toBe('custom');
    }

    const mapped = [new Error('a'), 'b', null].map(toValidationError());
    expect(mapped.map((e) => e.message)).toEqual(['a', 'b', 'Unknown validation error']);
  });

  it('supports unwrapResult and assertValid for SafeParseResult', () => {
    const ok = v.safeParse(UserSchema, {
      email: 'alice@example.com',
      addresses: [{ zip: '12345' }],
    });
    expect(unwrapResult(ok)).toEqual({
      email: 'alice@example.com',
      addresses: [{ zip: '12345' }],
    });
    assertValid(ok);
    expect(ok.output.email).toBe('alice@example.com');

    const fail = v.safeParse(UserSchema, { email: 'secret-bad', addresses: [{ zip: '12' }] });
    expect(() => unwrapResult(fail, { prefix: 'Bad input' })).toThrow(ValidationError);
    try {
      unwrapResult(fail, { prefix: 'Bad input' });
    } catch (err) {
      expect(err).toBeInstanceOf(ValidationError);
      expect((err as ValidationError).message).toBe(
        'Bad input: Invalid email at "email"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"',
      );
      expect((err as ValidationError).message).not.toContain('secret-bad');
    }

    expect(() => assertValid(fail, { prefix: 'Assert failed' })).toThrow('Assert failed:');
  });

  it('supports mergeValidationErrors for array and keyed record sources without mutating inputs', () => {
    const ok = v.safeParse(v.string(), 'ok');
    const a = v.safeParse(v.object({ id: v.pipe(v.string(), v.uuid()) }), { id: 'bad-id' });
    const b = v.safeParse(v.pipe(v.number(), v.minValue(1)), 0);
    expect(a.success).toBe(false);
    expect(b.success).toBe(false);
    if (a.success || b.success) return;

    const origPath = a.issues[0].path;

    expect(mergeValidationErrors([])).toBeNull();
    expect(mergeValidationErrors([ok, null, undefined])).toBeNull();
    expect(mergeValidationErrors({ params: ok, query: null, body: undefined })).toBeNull();

    const arrayMerged = mergeValidationErrors([ok, a, new v.ValiError(b.issues), null]);
    expect(arrayMerged).toBeInstanceOf(ValidationError);
    expect(arrayMerged?.details).toHaveLength(2);
    expect(arrayMerged?.message).toBe(
      'Validation error: Invalid UUID at "id"; Invalid value: Expected >=1 but received number',
    );

    const recordMerged = mergeValidationErrors(
      { params: a, query: b, body: ok },
      { prefix: 'Request invalid' },
    );
    expect(recordMerged).toBeInstanceOf(ValidationError);
    expect(recordMerged?.details).toHaveLength(2);
    expect(recordMerged?.message).toBe(
      'Request invalid: Invalid UUID at "params.id"; Invalid value: Expected >=1 but received number at "query"',
    );
    expect(recordMerged?.toFieldErrors()).toEqual({
      'params.id': ['Invalid UUID'],
      query: ['Invalid value: Expected >=1 but received number'],
    });
    // Original Valibot issues must never be mutated
    expect(a.issues[0].path).toBe(origPath);
    expect(a.issues[0].path).toHaveLength(1);
  });
});
