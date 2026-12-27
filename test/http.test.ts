import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import {
  createHttpFormatter,
  PROBLEM_JSON_CONTENT_TYPE,
  toProblemDetails,
  toProblemDetailsResponse,
} from '../src/http.js';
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

  it('supports extensions (protecting reserved keys), errors[] deduplication, and toProblemDetailsResponse', async () => {
    const emailRes = v.safeParse(v.object({ email: v.pipe(v.string(), v.email()) }), {
      email: 'bad',
    });
    expect(emailRes.success).toBe(false);
    if (emailRes.success) return;

    const dupIssues = [emailRes.issues[0], emailRes.issues[0]];
    const problem = toProblemDetails(dupIssues, {
      status: 422,
      instance: '/api/signup',
      extensions: {
        requestId: 'req_123',
        traceId: 'tr_456',
        status: 999,
        title: 'Should not overwrite',
        errors: ['bad'],
      },
    });

    expect(problem.status).toBe(422);
    expect(problem.title).toBe('Validation Failed');
    expect(problem.requestId).toBe('req_123');
    expect(problem.traceId).toBe('tr_456');
    expect(problem.errors).toHaveLength(1);

    const undeduped = toProblemDetails(dupIssues, { deduplicate: false });
    expect(undeduped.errors).toHaveLength(2);

    expect(PROBLEM_JSON_CONTENT_TYPE).toBe('application/problem+json');
    const response = toProblemDetailsResponse(dupIssues, {
      status: 422,
      instance: '/api/signup',
      headers: { 'x-request-id': 'req_123' },
      extensions: { requestId: 'req_123' },
    });

    expect(response).toBeInstanceOf(Response);
    expect(response.status).toBe(422);
    expect(response.headers.get('content-type')).toBe('application/problem+json; charset=utf-8');
    expect(response.headers.get('x-request-id')).toBe('req_123');
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.status).toBe(422);
    expect(body.instance).toBe('/api/signup');
    expect(body.requestId).toBe('req_123');
    expect(Array.isArray(body.errors)).toBe(true);
  });

  it('accepts SafeParseResult, HeadersInit variants, and createHttpFormatter with merged defaults', async () => {
    const ok = v.safeParse(OrderSchema, {
      customer: { email: 'a@b.com' },
      meta: { 'a/b~c': 'ok' },
    });
    expect(toProblemDetails(ok).errors).toEqual([]);

    const fail = v.safeParse(OrderSchema, {
      customer: { email: 'secret-bad' },
      meta: { 'a/b~c': 42 },
    });
    expect(fail.success).toBe(false);
    if (fail.success) return;

    const fromRes = toProblemDetailsResponse(fail, {
      status: 422,
      headers: [['X-Custom', 'tuple']],
    });
    expect(fromRes.headers.get('content-type')).toBe('application/problem+json; charset=utf-8');
    expect(fromRes.headers.get('x-custom')).toBe('tuple');

    const overriddenCt = toProblemDetailsResponse(fail, {
      headers: new Headers({ 'Content-Type': 'application/json' }),
    });
    expect(overriddenCt.headers.get('content-type')).toBe('application/json');

    const httpFmt = createHttpFormatter({
      type: 'https://api.example.com/errors/validation',
      status: 422,
      extensions: { service: 'orders', version: 'v1' },
      headers: { 'x-service': 'orders', 'x-shared': 'base' },
    });

    const p = httpFmt.toProblemDetails(fail, {
      instance: '/orders',
      extensions: { requestId: 'req_99', version: 'v2' },
    });
    expect(p.type).toBe('https://api.example.com/errors/validation');
    expect(p.service).toBe('orders');
    expect(p.version).toBe('v2');
    expect(p.requestId).toBe('req_99');

    const pDefault = httpFmt.toProblemDetails(fail);
    expect(pDefault.service).toBe('orders');

    const r = httpFmt.toProblemDetailsResponse(fail, {
      headers: { 'x-shared': 'override', 'x-trace': 'abc' },
    });
    expect(r.status).toBe(422);
    expect(r.headers.get('x-service')).toBe('orders');
    expect(r.headers.get('x-shared')).toBe('override');
    expect(r.headers.get('x-trace')).toBe('abc');
  });
});
