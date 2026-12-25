import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { fromResult } from '../src/index.js';
import { capitalizeFirst, sanitizeIssueMessage, stripTrailingPeriod } from '../src/sanitize.js';
import type { ValiIssueLike } from '../src/types.js';

function makeIssue(overrides: Partial<ValiIssueLike>): ValiIssueLike {
  return {
    kind: 'validation',
    type: 'custom',
    input: 'x',
    expected: null,
    received: '"x"',
    message: 'invalid',
    ...overrides,
  };
}

describe('sanitize helpers', () => {
  it('falls back cleanly when issue.message is empty or whitespace', () => {
    expect(sanitizeIssueMessage(makeIssue({ message: '', expected: 'string' }), false)).toBe(
      'Expected string',
    );
    expect(
      sanitizeIssueMessage(makeIssue({ message: '   ', expected: null, type: 'email' }), false),
    ).toBe('Invalid email');
    expect(sanitizeIssueMessage(makeIssue({ message: '', expected: null, type: '' }), false)).toBe(
      'Invalid input',
    );
  });

  it('replaces received literal with safe type name for every JS value type', () => {
    const cases: Array<[unknown, string]> = [
      [null, 'null'],
      [[1, 2], 'Array'],
      [{ a: 1 }, 'Object'],
      ['secret', 'string'],
      [42, 'number'],
      [true, 'boolean'],
      [BigInt(9), 'bigint'],
      [undefined, 'undefined'],
      [Symbol('s'), 'symbol'],
      [() => {}, 'function'],
    ];

    for (const [input, expectedType] of cases) {
      const issue = makeIssue({
        kind: 'schema',
        type: 'string',
        input,
        expected: 'string',
        received: '"raw-leak"',
        message: 'Invalid type: Expected string but received "raw-leak"',
      });
      expect(sanitizeIssueMessage(issue, false)).toBe(
        `Invalid type: Expected string but received ${expectedType}`,
      );
    }
  });

  it('handles capitalizeFirst edge cases', () => {
    expect(capitalizeFirst('')).toBe('');
    expect(capitalizeFirst('abc')).toBe('Abc');
    expect(capitalizeFirst('ABC')).toBe('ABC');
    expect(capitalizeFirst('"quoted"')).toBe('"quoted"');
    expect(capitalizeFirst('123')).toBe('123');
    expect(capitalizeFirst('übung')).toBe('übung');
  });

  it('handles stripTrailingPeriod without truncating ellipses', () => {
    expect(stripTrailingPeriod('Must be valid.')).toBe('Must be valid');
    expect(stripTrailingPeriod('Wait..')).toBe('Wait..');
    expect(stripTrailingPeriod('Wait...')).toBe('Wait...');
    expect(stripTrailingPeriod('No period')).toBe('No period');
  });

  it('redacts sensitive literals across real Valibot schemas and preserves counts', () => {
    expect(fromResult(v.safeParse(v.boolean(), 'secret-str'))?.message).toBe(
      'Validation error: Invalid type: Expected boolean but received string',
    );
    expect(fromResult(v.safeParse(v.bigint(), 'secret-str'))?.message).toBe(
      'Validation error: Invalid type: Expected bigint but received string',
    );
    expect(fromResult(v.safeParse(v.literal('admin'), 'secret-pw'))?.message).toBe(
      'Validation error: Invalid type: Expected "admin" but received string',
    );
    expect(fromResult(v.safeParse(v.picklist(['a', 'b']), 'secret-opt'))?.message).toBe(
      'Validation error: Invalid type: Expected ("a" | "b") but received string',
    );
    expect(fromResult(v.safeParse(v.pipe(v.string(), v.url()), 'not-a-url-secret'))?.message).toBe(
      'Validation error: Invalid URL',
    );
    expect(fromResult(v.safeParse(v.pipe(v.string(), v.uuid()), 'secret-id'))?.message).toBe(
      'Validation error: Invalid UUID',
    );
    expect(fromResult(v.safeParse(v.pipe(v.number(), v.maxValue(10)), 999))?.message).toBe(
      'Validation error: Invalid value: Expected <=10 but received number',
    );
    expect(fromResult(v.safeParse(v.pipe(v.string(), v.bytes(5)), 'ab'))?.message).toBe(
      'Validation error: Invalid bytes: Expected 5 but received 2',
    );
    expect(fromResult(v.safeParse(v.pipe(v.string(), v.words('en', 2)), 'one'))?.message).toBe(
      'Validation error: Invalid words: Expected 2 but received 1',
    );
    expect(fromResult(v.safeParse(v.pipe(v.string(), v.graphemes(4)), 'ab'))?.message).toBe(
      'Validation error: Invalid graphemes: Expected 4 but received 2',
    );
  });
});
