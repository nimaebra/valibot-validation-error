import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { de } from '../src/i18n.js';
import { createFormatter, isValidationError } from '../src/index.js';

describe('createFormatter', () => {
  const SignupSchema = v.object({
    email: v.pipe(v.string(), v.email()),
    password: v.pipe(v.string(), v.minLength(10), v.regex(/[!@#$]/, 'must include symbol')),
    meta: v.object({
      age: v.pipe(v.number(), v.minValue(18)),
    }),
  });

  it('applies shared defaults across converters and structured helpers', () => {
    const fmt = createFormatter({
      ...de,
      prefix: 'API-Fehler',
      includeReceived: true,
      redactPaths: ['password', 'email'],
      fallbackMessage: 'Unbekannter Fehler',
    });

    const res = v.safeParse(SignupSchema, {
      email: 'secret-bad-email',
      password: 'short',
      meta: { age: 15 },
    });
    expect(res.success).toBe(false);
    if (res.success) return;

    const err = fmt.fromResult(res);
    expect(err).not.toBeNull();
    expect(isValidationError(err)).toBe(true);
    expect(err.message).toContain('API-Fehler: ');
    expect(err.message).not.toContain('secret-bad-email');
    expect(err.message).toContain('but received 15');

    expect(fmt.formatMessage(res.issues)).toBe(err.message);
    expect(fmt.fromValiError(new v.ValiError(res.issues)).message).toBe(err.message);
    expect(fmt.fromValiIssue(res.issues[0]).message).toBe('API-Fehler: Invalid email bei "email"');
    expect(fmt.fromIssues(res.issues).message).toBe(err.message);
    expect(fmt.fromError(null).message).toBe('Unbekannter Fehler');
    expect(fmt.toValidationError()(new v.ValiError(res.issues)).message).toBe(err.message);

    const first = fmt.toFirstFieldError(res.issues);
    expect(first.email).toBe('Invalid email');
    expect(first.password).toBe('Invalid length: Expected >=10 but received 5');
    expect(first['meta.age']).toBe('Invalid value: Expected >=18 but received 15');

    const nested = fmt.toNestedErrors(res.issues);
    expect(nested.meta).toEqual({
      age: { _errors: ['Invalid value: Expected >=18 but received 15'] },
    });

    const flat = fmt.toFlat(res.issues);
    expect(flat.nested.email).toEqual(['Invalid email']);
    expect(fmt.toFieldErrors(res.issues).email).toEqual(['Invalid email']);
    expect(fmt.toArray(res.issues)).toHaveLength(4);
  });

  it('supports per-call overrides including custom messageBuilder and success null', () => {
    const fmt = createFormatter({ prefix: 'Default' });
    const ok = v.safeParse(v.string(), 'hello');
    expect(fmt.fromResult(ok)).toBeNull();

    const fail = v.safeParse(v.string(), 42);
    expect(fail.success).toBe(false);
    if (fail.success) return;

    expect(fmt.fromResult(fail, { prefix: 'Custom' }).message).toBe(
      'Custom: Invalid type: Expected string but received number',
    );
    expect(fmt.fromResult(fail, { messageBuilder: () => 'Override!' }).message).toBe('Override!');
    expect(fmt.formatMessage(fail.issues, { prefix: null })).toBe(
      'Invalid type: Expected string but received number',
    );
    expect(fmt.fromError(null, { fallbackMessage: 'Fallback override' }).message).toBe(
      'Fallback override',
    );
    expect(fmt.toValidationError({ prefix: 'Catch' })(new v.ValiError(fail.issues)).message).toBe(
      'Catch: Invalid type: Expected string but received number',
    );
  });
});
