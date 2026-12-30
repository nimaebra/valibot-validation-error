import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import {
  createFormatter,
  getFieldError,
  getFieldErrors,
  hasFieldError,
  isValidationError,
} from '../src/index.js';
import { parseStandard, type StandardSchemaLike } from '../src/standard-schema.js';

const Schema = v.object({
  address: v.object({ zip: v.string(), lines: v.array(v.string()) }),
  addressLine: v.string(),
  'a/b': v.object({ c: v.string() }),
});
const result = v.safeParse(Schema, { address: { lines: [1] }, addressLine: 1, 'a/b': {} });

describe('includeNested lookups', () => {
  it('stays exact by default', () => {
    expect(getFieldErrors(result, 'address')).toEqual([]);
    expect(hasFieldError(result, 'address')).toBe(false);
  });

  it('matches everything below a path but not similar names', () => {
    const nested = { includeNested: true };
    expect(getFieldErrors(result, 'address', nested)).toEqual([
      'Invalid key: Expected "zip" but received undefined',
      'Invalid type: Expected string but received number',
    ]);
    expect(getFieldErrors(result, 'address.lines', nested)).toHaveLength(1);
    expect(getFieldErrors(result, 'address.zip', nested)).toHaveLength(1);
    expect(getFieldError(result, 'address', nested)).toContain('"zip"');
    expect(hasFieldError(result, 'addr', nested)).toBe(false);
    expect(createFormatter().hasFieldError(result, 'address', nested)).toBe(true);
  });

  it('supports bracket and pointer paths', () => {
    expect(
      getFieldErrors(result, '["address"]', { includeNested: true, pathFormat: 'bracket' }),
    ).toHaveLength(2);
    expect(
      getFieldErrors(result, '/address', { includeNested: true, pathFormat: 'pointer' }),
    ).toHaveLength(2);
    expect(
      getFieldErrors(result, '/a~1b', { includeNested: true, pathFormat: 'pointer' }),
    ).toHaveLength(1);
  });
});

describe('parseStandard', () => {
  const User = v.object({ email: v.pipe(v.string(), v.email()), age: v.optional(v.number(), 18) });

  it('resolves with the transformed output', async () => {
    await expect(parseStandard(User, { email: 'a@b.co' })).resolves.toEqual({
      email: 'a@b.co',
      age: 18,
    });
  });

  it('rejects with a privacy-safe ValidationError', async () => {
    const err = await parseStandard(User, { email: 'SECRET' }, { prefix: 'API' }).catch((e) => e);
    expect(isValidationError(err)).toBe(true);
    expect(err.message).toBe('API: Invalid email at "email"');
    expect(err.toFieldErrors()).toEqual({ email: ['Invalid email'] });
  });

  it('supports async validators and other libraries', async () => {
    const asyncSchema = v.objectAsync({
      a: v.pipeAsync(
        v.string(),
        v.checkAsync(async () => false, 'taken'),
      ),
    });
    await expect(parseStandard(asyncSchema, { a: 'x' })).rejects.toThrow('Taken at "a"');

    const custom: StandardSchemaLike<number> = {
      '~standard': {
        validate: (value) =>
          typeof value === 'number' ? { value } : { issues: [{ message: 'no', path: ['n', 0] }] },
      },
    };
    const output: number = await parseStandard(custom, 4);
    expect(output).toBe(4);
    await expect(parseStandard(custom, 'x')).rejects.toThrow('No at "n[0]"');
  });

  it('turns a validator that throws synchronously into a rejection', async () => {
    const broken: StandardSchemaLike = {
      '~standard': {
        validate: () => {
          throw new TypeError('boom');
        },
      },
    };
    await expect(parseStandard(broken, 1)).rejects.toThrow(TypeError);
  });
});
