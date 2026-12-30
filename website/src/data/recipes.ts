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

export interface Subpath {
  id: string;
  /** Keys of the measured sizes; two keys show a range. */
  sizes: ('minimal' | 'core' | 'standardSchema' | 'http' | 'cli' | 'oneLocale')[];
  summary: string;
  code: CodeSample;
}

export const SUBPATHS: Subpath[] = [
  {
    id: 'core',
    sizes: ['minimal', 'core'],
    summary: 'Messages, field maps, lookups, merging and createFormatter.',
    code: {
      title: 'valibot-validation-error',
      language: 'ts',
      content: `import { createFormatter } from 'valibot-validation-error';

const fmt = createFormatter({
  prefix: 'Invalid payload',
  redactPaths: ['password', 'auth.*'],
});

const err = fmt.fromResult(result);`,
    },
  },
  {
    id: 'standard-schema',
    sizes: ['standardSchema'],
    summary: 'The same messages for Zod, ArkType and other Standard Schema libraries.',
    code: {
      title: 'valibot-validation-error/standard-schema',
      language: 'ts',
      content: `import { parseStandard } from 'valibot-validation-error/standard-schema';

// Works with sync and async schemas. Throws a ValidationError.
const order = await parseStandard(OrderSchema, input);`,
    },
  },
  {
    id: 'http',
    sizes: ['http'],
    summary: 'API responses in the RFC 9457 Problem Details format.',
    code: {
      title: 'valibot-validation-error/http',
      language: 'ts',
      content: `import { toProblemDetailsResponse } from 'valibot-validation-error/http';

return toProblemDetailsResponse(result, {
  status: 422,
  instance: '/api/orders',
  extensions: { requestId: 'req_01' },
});`,
    },
  },
  {
    id: 'cli',
    sizes: ['cli'],
    summary: 'Coloured terminal output that respects NO_COLOR.',
    code: {
      title: 'valibot-validation-error/cli',
      language: 'ts',
      content: `import { formatCliError } from 'valibot-validation-error/cli';

console.error(formatCliError(result, {
  groupByPath: true,
  showMetadata: true,
}));`,
    },
  },
  {
    id: 'i18n',
    sizes: ['oneLocale'],
    summary: '16 languages for the connecting words. You only ship the ones you import.',
    code: {
      title: 'valibot-validation-error/i18n',
      language: 'ts',
      content: `import { createMessageBuilder } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

const format = createMessageBuilder(de);
console.error(format(result.issues));`,
    },
  },
];

export const PRIVACY_SAMPLE: CodeSample = {
  title: 'validator.ts',
  content: `import { createFormatter } from 'valibot-validation-error';

const validator = createFormatter({
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.apiKey'],
});

const err = validator.fromResult(result);
// These fields stay hidden in messages, toJSON(), field maps,
// API responses and terminal output.`,
};
