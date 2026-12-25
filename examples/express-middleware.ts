import { toProblemDetails } from '../src/http.js';
import { isValiErrorLike, isValidationErrorLike } from '../src/index.js';

interface ExpressRequestLike {
  originalUrl: string;
}

interface ExpressResponseLike {
  status: (code: number) => ExpressResponseLike;
  type: (contentType: string) => ExpressResponseLike;
  json: (body: unknown) => unknown;
}

/** Example Express error-handling middleware returning RFC 9457 Problem Details. */
export function expressErrorMiddleware(
  err: unknown,
  req: ExpressRequestLike,
  res: ExpressResponseLike,
  next: (error?: unknown) => void,
): void {
  if (isValiErrorLike(err) || isValidationErrorLike(err)) {
    const problem = toProblemDetails(err, {
      status: 400,
      instance: req.originalUrl,
    });
    res.status(problem.status).type('application/problem+json').json(problem);
    return;
  }
  next(err);
}
