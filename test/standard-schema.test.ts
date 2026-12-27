import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import type { StandardSchemaIssueLike } from '../src/standard-schema.js';
import { fromStandardIssues, fromStandardResult } from '../src/standard-schema.js';

describe('standard-schema subpath', () => {
  it('converts real Valibot v1 ~standard.validate results with privacy redaction by default', async () => {
    const Schema = v.object({
      email: v.pipe(v.string(), v.email()),
      items: v.array(v.object({ qty: v.number() })),
    });

    const ok = await Schema['~standard'].validate({
      email: 'alice@example.com',
      items: [{ qty: 2 }],
    });
    expect(fromStandardResult(ok)).toBeNull();

    const fail = await Schema['~standard'].validate({
      email: 'secret-bad',
      items: [{ qty: 'two' }],
    });
    const err = fromStandardResult(fail);
    expect(err?.name).toBe('ValibotValidationError');
    expect(err?.message).toBe(
      'Validation error: Invalid email at "email"; Invalid type: Expected number but received string at "items[0].qty"',
    );
    expect(err?.message).not.toContain('secret-bad');
    expect(err?.message).not.toContain('"two"');

    const rawErr = fromStandardResult(fail, { includeReceived: true });
    expect(rawErr?.message).toBe(
      'Validation error: Invalid email: Received "secret-bad" at "email"; Invalid type: Expected number but received "two" at "items[0].qty"',
    );

    const selectiveErr = fromStandardResult(fail, {
      includeReceived: true,
      redactPaths: ['email'],
    });
    expect(selectiveErr?.message).not.toContain('secret-bad');
    expect(selectiveErr?.message).toContain('"two"');
  });

  it('redacts fallback Valibot-style literals on stripped Standard Schema issues', () => {
    const stripped: StandardSchemaIssueLike[] = [
      {
        message: 'Invalid email: Received "secret-token"',
        path: ['email'],
      },
      {
        message: 'Invalid type: Expected number but received "raw-val"',
        path: ['age'],
      },
    ];
    const err = fromStandardIssues(stripped);
    expect(err.message).toBe(
      'Validation error: Invalid email at "email"; Invalid type: Expected number but received string at "age"',
    );
    expect(err.message).not.toContain('secret-token');
    expect(err.message).not.toContain('raw-val');
  });

  it('supports bare PropertyKey, { key } segments, and Symbol keys', () => {
    const sym = Symbol('id');
    const issues: StandardSchemaIssueLike[] = [
      {
        message: 'must be non-empty',
        path: ['user', { key: 'tags' }, 0, sym],
      },
      {
        message: 'root failure',
      },
    ];

    const err = fromStandardIssues(issues, { prefix: 'Schema error' });
    expect(err.message).toBe(
      'Schema error: Must be non-empty at "user.tags[0][Symbol(id)]"; Root failure',
    );
    expect(err.toFieldErrors()).toEqual({
      _root: ['Root failure'],
      'user.tags[0][Symbol(id)]': ['Must be non-empty'],
    });
  });

  it('handles pure non-Valibot Standard Schema results cleanly', () => {
    expect(fromStandardResult({ value: 123 })).toBeNull();

    const err = fromStandardResult({
      issues: [
        { message: 'required' },
        { message: 'must be integer', path: [{ key: 'items' }, 2, 'qty'] },
      ],
    });
    expect(err?.message).toBe('Validation error: Required; Must be integer at "items[2].qty"');
    expect(err?.details).toHaveLength(2);
  });
});
