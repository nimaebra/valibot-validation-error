import type { CodeSample } from './docs.ts';

export interface Recipe {
  id: string;
  label: string;
  code: CodeSample;
}

export const RECIPES: Recipe[] = [
  {
    id: 'nextjs',
    label: 'Next.js',
    code: {
      title: 'app/api/orders/route.ts',
      content: `import * as v from 'valibot';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

export async function POST(req: Request) {
  const result = v.safeParse(OrderSchema, await req.json());
  if (!result.success) {
    return toProblemDetailsResponse(result.issues, {
      status: 422,
      instance: new URL(req.url).pathname,
    });
  }
  return Response.json({ ok: true });
}`,
    },
  },
  {
    id: 'hono',
    label: 'Hono',
    code: {
      title: 'src/index.ts',
      content: `import { isValiErrorLike, isValidationErrorLike } from 'valibot-validation-error';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

app.onError((err, c) => {
  if (isValiErrorLike(err) || isValidationErrorLike(err)) {
    return toProblemDetailsResponse(err, { status: 422, instance: c.req.path });
  }
  return c.json({ title: 'Internal Server Error', status: 500 }, 500);
});`,
    },
  },
  {
    id: 'express',
    label: 'Express',
    code: {
      title: 'src/middleware/errors.ts',
      content: `import { isValiErrorLike, isValidationErrorLike } from 'valibot-validation-error';
import { PROBLEM_JSON_CONTENT_TYPE, toProblemDetails } from 'valibot-validation-error/http';

export function errorMiddleware(err, req, res, next) {
  if (isValiErrorLike(err) || isValidationErrorLike(err)) {
    const problem = toProblemDetails(err, { status: 400, instance: req.originalUrl });
    return res.status(problem.status).type(PROBLEM_JSON_CONTENT_TYPE).json(problem);
  }
  next(err);
}`,
    },
  },
  {
    id: 'fastify',
    label: 'Fastify',
    code: {
      title: 'src/server.ts',
      content: `import { isValiErrorLike } from 'valibot-validation-error';
import { PROBLEM_JSON_CONTENT_TYPE, toProblemDetails } from 'valibot-validation-error/http';

app.setErrorHandler((err, req, reply) => {
  if (isValiErrorLike(err)) {
    const problem = toProblemDetails(err, { status: 400, instance: req.url });
    return reply.code(problem.status).type(PROBLEM_JSON_CONTENT_TYPE).send(problem);
  }
  reply.send(err);
});`,
    },
  },
  {
    id: 'react',
    label: 'React form',
    code: {
      title: 'src/components/SignupForm.tsx',
      content: `import { toFirstFieldError, toNestedErrors } from 'valibot-validation-error';

const result = v.safeParse(SignupSchema, values);
if (!result.success) {
  const errors = toFirstFieldError(result.issues, { rootKey: '$form' });
  const tree = toNestedErrors(result.issues);
  setFormErrors(errors);
}`,
    },
  },
  {
    id: 'cli',
    label: 'Command line',
    code: {
      title: 'src/cli.ts',
      content: `import { formatCliError } from 'valibot-validation-error/cli';

const result = v.safeParse(ConfigSchema, rawConfig);
if (!result.success) {
  console.error(formatCliError(result, { groupByPath: true, showMetadata: true }));
  process.exit(1);
}`,
    },
  },
];
