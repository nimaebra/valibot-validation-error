import vm from 'node:vm';
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  fromError,
  isValiErrorLike,
  isValidationError,
  isValidationErrorLike,
} from '../src/index.js';

describe('type guards & cross-realm safety', () => {
  it('identifies local ValidationError instances and ValiError instances', () => {
    const local = new ValidationError('bad');
    expect(isValidationError(local)).toBe(true);
    expect(isValidationErrorLike(local)).toBe(true);
    expect(isValiErrorLike(local)).toBe(false);

    let valiErr: unknown;
    try {
      v.parse(v.string(), 1);
    } catch (e) {
      valiErr = e;
    }
    expect(isValiErrorLike(valiErr)).toBe(true);
    expect(isValidationError(valiErr)).toBe(false);
    expect(isValidationErrorLike(valiErr)).toBe(false);
  });

  it('rejects primitives, null, plain Error, and malformed error-like objects', () => {
    for (const val of [null, undefined, 0, 'err', true, {}, new Error('x')]) {
      expect(isValidationError(val)).toBe(false);
      expect(isValidationErrorLike(val)).toBe(false);
      expect(isValiErrorLike(val)).toBe(false);
    }

    expect(
      isValiErrorLike({
        name: 'ValiError',
        message: 'bad',
        issues: [{ notAMessage: true }],
      }),
    ).toBe(false);

    expect(
      isValidationErrorLike({
        name: 'ValibotValidationError',
        message: 'bad',
        details: 'not-an-array',
      }),
    ).toBe(false);
  });

  it('recognizes cross-realm ValiError-like and ValidationError-like objects from node:vm', () => {
    const crossRealmVali = vm.runInNewContext(`
      const err = new Error('Invalid type');
      err.name = 'ValiError';
      err.issues = [{
        kind: 'schema',
        type: 'string',
        input: 42,
        expected: 'string',
        received: '42',
        message: 'Invalid type: Expected string but received 42',
      }];
      err;
    `);

    expect(crossRealmVali instanceof Error).toBe(false);
    expect(isValiErrorLike(crossRealmVali)).toBe(true);

    const converted = fromError(crossRealmVali);
    expect(isValidationError(converted)).toBe(true);
    expect(converted.message).toBe(
      'Validation error: Invalid type: Expected string but received number',
    );

    const crossRealmValidationErr = vm.runInNewContext(`
      const err = new Error('Cross-realm validation error');
      err.name = 'ValibotValidationError';
      err.details = [{
        kind: 'validation',
        type: 'email',
        input: 'x',
        expected: null,
        received: '"x"',
        message: 'Invalid email',
      }];
      err;
    `);

    expect(crossRealmValidationErr instanceof Error).toBe(false);
    expect(isValidationError(crossRealmValidationErr)).toBe(false);
    expect(isValidationErrorLike(crossRealmValidationErr)).toBe(true);

    const normalized = fromError(crossRealmValidationErr);
    expect(isValidationError(normalized)).toBe(true);
    expect(normalized.message).toBe('Cross-realm validation error');
    expect(normalized.details).toHaveLength(1);
    expect(normalized.cause).toBe(crossRealmValidationErr);
  });
});
