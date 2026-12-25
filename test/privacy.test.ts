import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { fromResult } from '../src/index.js';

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
});
