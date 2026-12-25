import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { createMessageBuilder, fromIssues } from '../src/index.js';
import type { ValiIssueLike } from '../src/index.js';

function makeIssue(overrides: Partial<ValiIssueLike> = {}): ValiIssueLike {
  return {
    kind: 'validation',
    type: 'custom',
    input: 'x',
    expected: null,
    received: '"x"',
    message: 'invalid value',
    ...overrides,
  };
}

describe('createMessageBuilder', () => {
  it('supports prefix, prefixSeparator, issueSeparator, and pathSeparator options', () => {
    const issues = [
      makeIssue({
        message: 'required field.',
        path: [{ type: 'object', origin: 'value', input: {}, key: 'name', value: undefined }],
      }),
      makeIssue({
        message: 'must be positive.',
        path: [{ type: 'object', origin: 'value', input: {}, key: 'age', value: -1 }],
      }),
    ];

    const builder = createMessageBuilder({
      prefix: 'Request failed',
      prefixSeparator: ' -> ',
      issueSeparator: ' | ',
      pathSeparator: ' in ',
    });

    expect(builder(issues)).toBe(
      'Request failed -> Required field in "name" | Must be positive in "age"',
    );
  });

  it('omits prefix when null or empty string', () => {
    const issues = [makeIssue({ message: 'bad input' })];
    expect(createMessageBuilder({ prefix: null })(issues)).toBe('Bad input');
    expect(createMessageBuilder({ prefix: '' })(issues)).toBe('Bad input');
  });

  it('omits path when includePath is false', () => {
    const issues = [
      makeIssue({
        message: 'bad input',
        path: [{ type: 'object', origin: 'value', input: {}, key: 'field', value: 1 }],
      }),
    ];
    expect(createMessageBuilder({ includePath: false })(issues)).toBe(
      'Validation error: Bad input',
    );
  });

  it('supports bracket and pointer pathFormat options', () => {
    const issues = [
      makeIssue({
        message: 'invalid zip',
        path: [
          { type: 'object', origin: 'value', input: {}, key: 'user', value: {} },
          { type: 'array', origin: 'value', input: [], key: 0, value: {} },
          { type: 'object', origin: 'value', input: {}, key: 'zip', value: '1' },
        ],
      }),
    ];

    expect(createMessageBuilder({ pathFormat: 'bracket' })(issues)).toBe(
      'Validation error: Invalid zip at ["user"][0]["zip"]',
    );
    expect(createMessageBuilder({ pathFormat: 'pointer' })(issues)).toBe(
      'Validation error: Invalid zip at /user/0/zip',
    );
  });

  it('supports custom formatPath and formatIssue hooks', () => {
    const issues = [
      makeIssue({
        message: 'too short',
        path: [{ type: 'object', origin: 'value', input: {}, key: 'username', value: 'a' }],
      }),
    ];

    expect(
      createMessageBuilder({
        formatPath: (path) => path.map((p) => String(p.key)).join('>'),
      })(issues),
    ).toBe('Validation error: Too short at username');

    expect(
      createMessageBuilder({
        formatIssue: (_issue, ctx) => `[${ctx.formattedPath}] ${ctx.sanitizedMessage}`,
      })(issues),
    ).toBe('Validation error: [username] too short');
  });

  it('deduplicates identical formatted messages when deduplicate is true', () => {
    const issues = [
      makeIssue({ message: 'same error' }),
      makeIssue({ message: 'same error' }),
      makeIssue({ message: 'other error' }),
    ];

    expect(createMessageBuilder({ deduplicate: true })(issues)).toBe(
      'Validation error: Same error; Other error',
    );
    expect(createMessageBuilder({ deduplicate: false })(issues)).toBe(
      'Validation error: Same error; Same error; Other error',
    );
  });

  it('truncates issues and formats overflow summary', () => {
    const issues = Array.from({ length: 5 }, (_, i) => makeIssue({ message: `error ${i + 1}` }));

    expect(createMessageBuilder({ maxIssuesInMessage: 2 })(issues)).toBe(
      'Validation error: Error 1; Error 2; ...and 3 more issues',
    );
    expect(createMessageBuilder({ maxIssuesInMessage: 4 })(issues)).toBe(
      'Validation error: Error 1; Error 2; Error 3; Error 4; ...and 1 more issue',
    );
    expect(createMessageBuilder({ maxIssuesInMessage: 2, showOverflowCount: false })(issues)).toBe(
      'Validation error: Error 1; Error 2',
    );
    expect(
      createMessageBuilder({
        maxIssuesInMessage: 2,
        showOverflowCount: (n) => `+${n} more`,
      })(issues),
    ).toBe('Validation error: Error 1; Error 2; +3 more');
  });

  it('matches readability snapshots for real-world schemas', () => {
    const SignupSchema = v.object({
      username: v.pipe(v.string(), v.minLength(3)),
      email: v.pipe(v.string(), v.email()),
      password: v.pipe(v.string(), v.minLength(12)),
      meta: v.object({
        'content-type': v.literal('application/json'),
      }),
    });

    const res = v.safeParse(SignupSchema, {
      username: 'ab',
      email: 'alice@bad',
      password: 'hunter2',
      meta: { 'content-type': 'text/plain' },
    });

    expect(res.success).toBe(false);
    if (res.success) return;

    expect(fromIssues(res.issues).message).toMatchInlineSnapshot(
      `"Validation error: Invalid length: Expected >=3 but received 2 at "username"; Invalid email at "email"; Invalid length: Expected >=12 but received 7 at "password"; Invalid type: Expected "application/json" but received string at "meta[\"content-type\"]""`,
    );
  });

  it('handles edge-case maxIssuesInMessage values and empty custom formatPath', () => {
    const issues = [
      makeIssue({
        message: 'err 1',
        path: [{ type: 'object', origin: 'value', input: {}, key: 'a', value: 1 }],
      }),
      makeIssue({ message: 'err 2' }),
      makeIssue({ message: 'err 3' }),
    ];

    expect(createMessageBuilder({ maxIssuesInMessage: 0 })(issues)).toBe(
      'Validation error: ...and 3 more issues',
    );
    expect(createMessageBuilder({ maxIssuesInMessage: -5, showOverflowCount: false })(issues)).toBe(
      'Validation error',
    );
    expect(createMessageBuilder({ maxIssuesInMessage: 2.9 })(issues)).toBe(
      'Validation error: Err 1 at "a"; Err 2; ...and 1 more issue',
    );
    expect(createMessageBuilder({ maxIssuesInMessage: Number.POSITIVE_INFINITY })(issues)).toBe(
      'Validation error: Err 1 at "a"; Err 2; Err 3',
    );
    expect(createMessageBuilder({ formatPath: () => '' })(issues)).toBe(
      'Validation error: Err 1; Err 2; Err 3',
    );
    expect(createMessageBuilder({ formatPath: () => undefined })(issues)).toBe(
      'Validation error: Err 1; Err 2; Err 3',
    );
  });
});
