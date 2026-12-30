import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('examples smoke tests', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('executes all runnable examples cleanly', async () => {
    await import('../examples/basic-parse.js');
    await import('../examples/safe-parse.js');
    await import('../examples/configured-formatter.js');
    await import('../examples/form-errors.js');
    await import('../examples/cli-output.js');
    await import('../examples/i18n-presets.js');
    await import('../examples/unwrap-and-assert.js');
    await import('../examples/merge-errors.js');
    await import('../examples/field-lookups.js');
    await import('../examples/subpath-formatters.js');
    await import('../examples/nested-lookups.js');
    await import('../examples/parse-standard.js');

    const { POST } = await import('../examples/nextjs-route-handler.js');
    const req = new Request('http://localhost/api/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ customer: { email: 'bad' }, items: [] }),
    });
    const res = await POST(req);
    expect(res.status).toBe(422);

    const { honoErrorHandler } = await import('../examples/hono-middleware.js');
    expect(honoErrorHandler(new Error('boom'), { req: { path: '/' }, json: (d) => d })).toEqual({
      title: 'Internal Server Error',
      status: 500,
    });

    const { expressErrorMiddleware } = await import('../examples/express-middleware.js');
    const next = vi.fn();
    expressErrorMiddleware(
      new Error('boom'),
      { originalUrl: '/' },
      { status: () => ({}) as never, type: () => ({}) as never, json: () => ({}) },
      next,
    );
    expect(next).toHaveBeenCalledOnce();
  });
});
