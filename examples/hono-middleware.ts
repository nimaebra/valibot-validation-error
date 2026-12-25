import { toProblemDetails } from '../src/http.js';
import { isValiErrorLike, isValidationErrorLike } from '../src/index.js';

interface HonoContextLike {
  req: { path: string };
  json: (data: unknown, status: number, headers?: Record<string, string>) => unknown;
}

/** Example Hono `app.onError(...)` handler returning RFC 9457 Problem Details. */
export function honoErrorHandler(err: unknown, c: HonoContextLike): unknown {
  if (isValiErrorLike(err) || isValidationErrorLike(err)) {
    const problem = toProblemDetails(err, {
      status: 422,
      instance: c.req.path,
    });
    return c.json(problem, 422, { 'Content-Type': 'application/problem+json' });
  }
  return c.json({ title: 'Internal Server Error', status: 500 }, 500);
}
