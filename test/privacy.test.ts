import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { formatCliError } from '../src/cli.js';
import { toProblemDetails } from '../src/http.js';
import { fromResult, toFieldErrors } from '../src/index.js';

describe('privacy & i18n handling', () => {
  it('redacts sensitive literal inputs by default while preserving type names', () => {
    const secret = 'super-secret-password-999';
    const emailRes = v.safeParse(v.pipe(v.string(), v.email()), secret);
    const err = fromResult(emailRes);
    expect(err?.message).toBe('Validation error: Invalid email');
    expect(err?.message).not.toContain(secret);

    const numRes = v.safeParse(v.number(), secret);
    const numErr = fromResult(numRes);
    expect(numErr?.message).toBe(
      'Validation error: Invalid type: Expected number but received string',
    );
    expect(numErr?.message).not.toContain(secret);
  });

  it('redacts numeric literal values in minValue/maxValue by default', () => {
    const res = v.safeParse(v.pipe(v.number(), v.minValue(18)), 13);
    const err = fromResult(res);
    expect(err?.message).toBe('Validation error: Invalid value: Expected >=18 but received number');
    expect(err?.message).not.toContain('13');
  });

  it('preserves non-sensitive counts in length/size/bytes actions', () => {
    expect(fromResult(v.safeParse(v.pipe(v.string(), v.minLength(8)), 'abc'))?.message).toBe(
      'Validation error: Invalid length: Expected >=8 but received 3',
    );
    expect(
      fromResult(v.safeParse(v.pipe(v.array(v.string()), v.maxLength(1)), ['a', 'b']))?.message,
    ).toBe('Validation error: Invalid length: Expected <=1 but received 2');
    expect(
      fromResult(v.safeParse(v.pipe(v.set(v.string()), v.minSize(2)), new Set(['only'])))?.message,
    ).toBe('Validation error: Invalid size: Expected >=2 but received 1');
  });

  it('allows opting into raw received values via includeReceived: true', () => {
    const res = v.safeParse(v.pipe(v.string(), v.email()), 'bad@');
    const err = fromResult(res, { includeReceived: true });
    expect(err?.message).toBe('Validation error: Invalid email: Received "bad@"');
  });

  it('preserves custom and non-ASCII/i18n messages without mangling casing or punctuation', () => {
    const PersianSchema = v.pipe(v.string(), v.minLength(3, 'حداقل ۳ کاراکتر وارد کنید.'));
    expect(fromResult(v.safeParse(PersianSchema, 'ا'))?.message).toBe(
      'Validation error: حداقل ۳ کاراکتر وارد کنید.',
    );

    const GermanSchema = v.pipe(
      v.string(),
      v.check(() => false, 'ungültige Eingabe'),
    );
    expect(fromResult(v.safeParse(GermanSchema, 'x'), { capitalize: false })?.message).toBe(
      'Validation error: ungültige Eingabe',
    );

    const AcronymSchema = v.pipe(
      v.string(),
      v.check(() => false, 'UUID must be v4'),
    );
    expect(fromResult(v.safeParse(AcronymSchema, 'x'))?.message).toBe(
      'Validation error: UUID must be v4',
    );

    const EmojiSchema = v.pipe(
      v.string(),
      v.check(() => false, '⚠️ invalid token'),
    );
    expect(fromResult(v.safeParse(EmojiSchema, 'x'))?.message).toBe(
      'Validation error: ⚠️ invalid token',
    );
  });

  it('supports selective redactPaths (exact, *, [*], **, RegExp, predicate) across APIs', () => {
    const AuthSchema = v.object({
      username: v.pipe(v.string(), v.email()),
      password: v.pipe(v.string(), v.email()),
      auth: v.object({
        token: v.pipe(v.string(), v.email()),
      }),
      users: v.array(
        v.object({
          ssn: v.pipe(v.string(), v.email()),
        }),
      ),
      deep: v.object({
        nested: v.object({
          apiKey: v.pipe(v.string(), v.email()),
        }),
      }),
      pin: v.number(),
    });

    const res = v.safeParse(AuthSchema, {
      username: 'visible@bad',
      password: 'secret-password',
      auth: { token: 'secret-token' },
      users: [{ ssn: 'secret-ssn' }],
      deep: { nested: { apiKey: 'secret-api-key' } },
      pin: 'secret-pin',
    });
    expect(res.success).toBe(false);
    if (res.success) return;

    const redactPaths = ['password', 'auth.*', 'users[*].ssn', '**.apiKey', /^pin$/];

    const err = fromResult(res, { includeReceived: true, redactPaths });
    expect(err.message).toContain('visible@bad');
    expect(err.message).not.toContain('secret-password');
    expect(err.message).not.toContain('secret-token');
    expect(err.message).not.toContain('secret-ssn');
    expect(err.message).not.toContain('secret-api-key');
    expect(err.message).not.toContain('secret-pin');

    const json = err.toJSON({ includeReceived: true, redactPaths });
    const jsonStr = JSON.stringify(json);
    expect(jsonStr).toContain('visible@bad');
    expect(jsonStr).not.toContain('secret-password');
    expect(jsonStr).not.toContain('secret-token');
    expect(jsonStr).not.toContain('secret-ssn');
    expect(jsonStr).not.toContain('secret-api-key');
    expect(jsonStr).not.toContain('secret-pin');

    const fields = toFieldErrors(res.issues, { includeReceived: true, redactPaths });
    expect(fields.username?.[0]).toContain('visible@bad');
    expect(fields.password?.[0]).not.toContain('secret-password');

    const problem = toProblemDetails(res.issues, { includeReceived: true, redactPaths });
    expect(problem.detail).toContain('visible@bad');
    expect(problem.detail).not.toContain('secret-password');
    expect(JSON.stringify(problem.errors)).not.toContain('secret-api-key');

    const cli = formatCliError(res.issues, {
      colors: false,
      includeReceived: true,
      redactPaths: (path) => path === 'password',
    });
    expect(cli).toContain('visible@bad');
    expect(cli).not.toContain('secret-password');
    expect(cli).toContain('secret-token');
  });

  it('matches bracketed special-character keys against redactPaths wildcards and caches regexes', () => {
    const SecretMeta = v.object({
      meta: v.object({
        'api-key': v.pipe(v.string(), v.email()),
        'public-note': v.pipe(v.string(), v.email()),
      }),
    });
    const res = v.safeParse(SecretMeta, {
      meta: {
        'api-key': 'super-secret-api-key',
        'public-note': 'visible-note',
      },
    });
    expect(res.success).toBe(false);
    if (res.success) return;

    const err = fromResult(res, {
      includeReceived: true,
      redactPaths: ['**.api-key'],
    });
    expect(err.message).not.toContain('super-secret-api-key');
    expect(err.message).toContain('visible-note');
  });
});
