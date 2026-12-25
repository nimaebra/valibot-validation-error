import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { toProblemDetails } from '../src/http.js';
import { fromResult } from '../src/index.js';

const OrderSchema = v.object({
  customer: v.object({
    email: v.pipe(v.string(), v.email()),
  }),
  meta: v.object({
    'a/b~c': v.string(),
  }),
});

describe('http subpath (RFC 9457 Problem Details)', () => {
  it('converts ValidationError, ValiError, and raw issues to RFC 9457 format', () => {
    const res = v.safeParse(OrderSchema, {
      customer: { email: 'secret-bad' },
      meta: { 'a/b~c': 42 },
    });
    expect(res.success).toBe(false);
    if (res.success) return;

    const validationError = fromResult(res);
    expect(validationError).not.toBeNull();
    if (!validationError) return;

    const fromVE = toProblemDetails(validationError, {
      status: 422,
      title: 'Unprocessable Entity',
      type: 'https://example.com/probs/validation',
      instance: '/orders',
    });

    expect(fromVE).toEqual({
      type: 'https://example.com/probs/validation',
      title: 'Unprocessable Entity',
      status: 422,
      detail:
        'Invalid email at /customer/email; Invalid type: Expected string but received number at /meta/a~1b~0c',
      instance: '/orders',
      errors: [
        {
          pointer: '/customer/email',
          message: 'Invalid email',
          kind: 'validation',
          type: 'email',
        },
        {
          pointer: '/meta/a~1b~0c',
          message: 'Invalid type: Expected string but received number',
          kind: 'schema',
          type: 'string',
        },
      ],
    });

    // Accepts raw issues and omits instance when undefined
    const fromRaw = toProblemDetails(res.issues);
    expect(fromRaw.status).toBe(400);
    expect(fromRaw.title).toBe('Validation Failed');
    expect(fromRaw.type).toBe('about:blank');
    expect('instance' in fromRaw).toBe(false);

    // Accepts ValiError directly
    const valiError = new v.ValiError(res.issues);
    expect(toProblemDetails(valiError).errors).toEqual(fromVE.errors);
  });

  it('uses empty string pointer for root-level issues', () => {
    const res = v.safeParse(v.pipe(v.string(), v.minLength(3)), 'a');
    expect(res.success).toBe(false);
    if (res.success) return;

    const problem = toProblemDetails(res.issues);
    expect(problem.errors).toEqual([
      {
        pointer: '',
        message: 'Invalid length: Expected >=3 but received 1',
        kind: 'validation',
        type: 'min_length',
      },
    ]);
  });

  it('handles empty arrays, nested unions, includeReceived, capitalize, prefix, and truncation', () => {
    expect(toProblemDetails([])).toEqual({
      type: 'about:blank',
      title: 'Validation Failed',
      status: 400,
      detail: '',
      errors: [],
    });

    const UnionSchema = v.union([v.object({ a: v.string() }), v.object({ b: v.number() })]);
    const res = v.safeParse(UnionSchema, { a: 123 });
    expect(res.success).toBe(false);
    if (res.success) return;

    const problem = toProblemDetails(res.issues, {
      prefix: 'Bad request',
      includeReceived: true,
      capitalize: false,
      maxIssuesInMessage: 1,
    });
    expect(problem.detail).toContain('Bad request: ');
    expect(problem.detail).toContain('but received 123');
    expect(problem.errors).toHaveLength(2);
    expect(problem.errors[0]?.pointer).toBe('/a');
    expect(problem.errors[1]?.pointer).toBe('/b');
  });
});
