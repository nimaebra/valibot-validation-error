export interface DocSection {
  id: string;
  heading: string;
  body: string;
  bullets?: string[];
  code?: {
    title?: string;
    content: string;
  };
  table?: {
    headers: string[];
    rows: string[][];
  };
}

export interface DocPage {
  slug: string;
  title: string;
  category: string;
  summary: string;
  sections: DocSection[];
}

export const DOC_PAGES: DocPage[] = [
  {
    slug: 'getting-started',
    title: 'Getting Started',
    category: 'Introduction',
    summary:
      'Install valibot-validation-error and format your first Valibot v1 error in under a minute.',
    sections: [
      {
        id: 'installation',
        heading: 'Installation',
        body: 'valibot-validation-error has zero runtime dependencies, dual ESM + CJS output, full TypeScript declarations, and treats valibot (^1.0.0) as an optional peer dependency (not needed if you only use ./standard-schema).',
        code: {
          title: 'terminal',
          content: `pnpm add valibot-validation-error
# or
npm install valibot-validation-error
# or
yarn add valibot-validation-error
# or
bun add valibot-validation-error`,
        },
      },
      {
        id: 'safe-parse',
        heading: 'Quick Start with v.safeParse',
        body: 'fromResult accepts a Valibot SafeParseResult directly and returns a typed ValidationError on failure or null on success, with TypeScript narrowing overloads built in.',
        code: {
          title: 'signup.ts',
          content: `import * as v from 'valibot';
import { fromResult } from 'valibot-validation-error';

const UserSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  addresses: v.array(v.object({ zip: v.pipe(v.string(), v.minLength(5)) })),
});

const result = v.safeParse(UserSchema, {
  email: 'secret-bad-input',
  addresses: [{ zip: '12' }],
});

if (!result.success) {
  const err = fromResult(result, { prefix: 'Invalid payload' });
  console.error(err.toString());
  // Invalid payload: Invalid email at "email"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"
}`,
        },
      },
      {
        id: 'try-catch',
        heading: 'Quick Start with v.parse (try/catch)',
        body: 'Wrap thrown ValiError instances with fromError or fromValiError while preserving the original issues array on details and the thrown error on cause.',
        code: {
          title: 'handler.ts',
          content: `import * as v from 'valibot';
import { fromError, isValidationError } from 'valibot-validation-error';

try {
  v.parse(UserSchema, payload);
} catch (err) {
  const validationError = fromError(err);
  if (isValidationError(validationError)) {
    console.error(validationError.toString());
    console.error(validationError.details); // original Valibot issues
    console.error(validationError.cause);   // original ValiError
  }
}`,
        },
      },
      {
        id: 'bundle-sizes',
        heading: 'Measured Bundle Sizes',
        body: 'Every subpath is opt-in and marked sideEffects: false. Sizes below are measured by esbuild minify + gzip in our automated bundle-size CI test.',
        table: {
          headers: ['Import', 'Gzipped Size', 'Notes'],
          rows: [
            [
              'fromValiError (core minimal)',
              '3.1 KB',
              'Tree-shakes formatter, nested, first, http, cli, i18n',
            ],
            ['Full core (.)', '4.3 KB', 'All converters, structured helpers, createFormatter'],
            ['./standard-schema', '3.3 KB', 'Works without valibot installed'],
            ['./http', '2.8 KB', 'RFC 9457 Problem Details + Response helper'],
            ['./cli', '2.8 KB', 'ANSI pretty-printer + groupByPath'],
            ['./i18n (single locale, e.g. de)', '2.9 KB', 'Unused locales tree-shake completely'],
          ],
        },
      },
    ],
  },
  {
    slug: 'converters-and-formatter',
    title: 'Converters & createFormatter',
    category: 'Core API',
    summary:
      'Convert ValiError, issues, SafeParseResult, or unknown thrown values — or configure defaults once with createFormatter.',
    sections: [
      {
        id: 'converters',
        heading: 'Standalone Converters',
        body: 'Import only the converter you need for minimal bundle footprint.',
        table: {
          headers: ['Export', 'Input', 'Return Type'],
          rows: [
            ['fromValiError(err, opts?)', 'ValiErrorLike<TIssue>', 'ValidationError<TIssue>'],
            ['fromValiIssue(issue, opts?)', 'TIssue', 'ValidationError<TIssue>'],
            ['fromIssues(issues, opts?)', 'readonly TIssue[]', 'ValidationError<TIssue>'],
            [
              'fromResult(result, opts?)',
              'SafeParseResultLike<TIssue>',
              'ValidationError<TIssue> | null',
            ],
            ['fromError(error, opts?)', 'unknown', 'ValidationError'],
            ['toValidationError(opts?)', 'opts?', '(error: unknown) => ValidationError'],
          ],
        },
      },
      {
        id: 'create-formatter',
        heading: 'Configured Formatter Factory (v1.1.0)',
        body: 'createFormatter binds shared defaults (prefix, locale preset, privacy redaction rules, pathFormat, unionStrategy) once at startup and exposes every converter and structured helper with a cached MessageBuilder for the no-override fast path.',
        code: {
          title: 'lib/validation.ts',
          content: `import { createFormatter } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

export const validator = createFormatter({
  ...de,
  prefix: 'API-Fehler',
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn'],
  fallbackMessage: 'Unbekannter Validierungsfehler',
});

// Reuse across routes, services, and forms:
const err = validator.fromResult(result);
const fields = validator.toFirstFieldError(result.issues);
const tree = validator.toNestedErrors(result.issues);

// Override per call whenever needed:
const debugErr = validator.fromResult(result, { prefix: 'Debug' });`,
        },
      },
      {
        id: 'type-guards',
        heading: 'Cross-Realm Type Guards',
        body: 'isValiErrorLike and isValidationErrorLike use structural duck-typing instead of instanceof, so they remain safe across Node VM realms, iframes, and multiple installed package versions.',
        bullets: [
          'isValidationError(error): strict instanceof ValidationError check.',
          'isValidationErrorLike(error): cross-realm guard verifying name === "ValibotValidationError", string message, and array details.',
          'isValiErrorLike(error): cross-realm guard verifying ValiError name, message, and well-formed issues array.',
        ],
      },
    ],
  },
  {
    slug: 'formatting-options',
    title: 'Formatting Options',
    category: 'Core API',
    summary:
      'Fine-tune prefixes, separators, overflow counts, union expansion, deduplication, and custom issue formatters.',
    sections: [
      {
        id: 'options-reference',
        heading: 'MessageBuilderOptions',
        body: 'All converters and createMessageBuilder accept the same deterministic 6-stage pipeline options: sub-issue expansion, privacy redaction, ASCII-safe capitalization, path formatting, deduplication, and truncation with overflow summary.',
        table: {
          headers: ['Option', 'Type', 'Default', 'Description'],
          rows: [
            [
              'prefix',
              'string | null',
              "'Validation error'",
              'Prepended text. Pass null or "" to omit.',
            ],
            ['prefixSeparator', 'string', "': '", 'Separator between prefix and body.'],
            ['issueSeparator', 'string', "'; '", 'Separator between formatted issues.'],
            ['unionSeparator', 'string', "' or '", 'Separator between collapsed union branches.'],
            ['maxIssuesInMessage', 'number', '99', 'Maximum issues included in message.'],
            [
              'showOverflowCount',
              'boolean | (n) => string',
              'true',
              'Appends "...and N more issue(s)" when truncated.',
            ],
            ['includePath', 'boolean', 'true', 'Appends formatted field paths.'],
            ['pathFormat', "'dot' | 'bracket' | 'pointer'", "'dot'", 'Path notation style.'],
            ['pathSeparator', 'string', "' at '", 'Separator before path segment.'],
            ['capitalize', 'boolean', 'true', 'Uppercases leading ASCII lowercase letters only.'],
            ['deduplicate', 'boolean', 'true', 'Collapses duplicate formatted strings.'],
            ['includeReceived', 'boolean', 'false', 'Opt in to raw received literal input values.'],
            [
              'redactPaths',
              'RedactPathsOption',
              'undefined',
              'Force-redact matching paths even when includeReceived is true.',
            ],
            [
              'unionStrategy',
              "'smart' | 'parent' | 'flatten'",
              "'smart'",
              'How nested issue.issues are expanded.',
            ],
            ['maxUnionDepth', 'number', '5', 'Cycle-safe recursion depth limit.'],
          ],
        },
      },
      {
        id: 'union-strategies',
        heading: 'Union & Variant Strategies',
        body: 'Composite Valibot issues (union, variant, intersect, and async variants) are expanded cleanly without duplicate noise.',
        bullets: [
          "smart (default): collapses simple schema-only unions into the parent message, groups same-path validation branches with ' or ', and expands distinct-path branches clearly.",
          'parent: renders only the top-level parent union message.',
          'flatten: recursively flattens all child issues into top-level entries.',
        ],
      },
      {
        id: 'custom-hook',
        heading: 'Custom formatIssue Hook',
        body: 'Override individual issue formatting while still receiving the privacy-sanitized message and formatted path.',
        code: {
          title: 'custom-hook.ts',
          content: `import { createMessageBuilder } from 'valibot-validation-error';

const format = createMessageBuilder({
  prefix: null,
  formatIssue: (issue, ctx) => {
    const loc = ctx.formattedPath ? \`[\${ctx.formattedPath}] \` : '';
    return \`\${loc}\${ctx.sanitizedMessage} (\${issue.type})\`;
  },
});`,
        },
      },
    ],
  },
  {
    slug: 'structured-outputs',
    title: 'Structured Outputs',
    category: 'Core API',
    summary:
      'Transform issues into arrays, flat maps, first-error maps, schema-mirrored nested trees, and privacy-safe JSON.',
    sections: [
      {
        id: 'overview',
        heading: 'Choosing the Right Shape',
        body: 'Every structured helper works standalone (tree-shakeable) and honors includeReceived, redactPaths, pathFormat, capitalize, deduplicate, and unionStrategy.',
        table: {
          headers: ['Helper', 'Output Shape', 'Best For'],
          rows: [
            ['toArray(issues, opts?)', 'string[]', 'Alert banners and log lines'],
            [
              'toFlat(issues, opts?)',
              '{ root: string[], nested: Record<string, string[]> }',
              'Separating form-level vs field-level errors',
            ],
            [
              'toFieldErrors(issues, opts?)',
              'Record<string, string[]>',
              'Showing all errors per input',
            ],
            [
              'toFirstFieldError(issues, opts?)',
              'Record<string, string>',
              'Single inline error message per input (v1.1.0)',
            ],
            [
              'toNestedErrors(issues, opts?)',
              'NestedValidationErrors',
              'Complex nested forms & arrays with container errors (v1.1.0)',
            ],
            [
              'err.toJSON(opts?)',
              'ValidationErrorJSON',
              'Structured logs & APIs (BigInt/circular safe)',
            ],
          ],
        },
      },
      {
        id: 'first-and-nested',
        heading: 'toFirstFieldError & toNestedErrors (v1.1.0)',
        body: 'toNestedErrors mirrors the exact shape of your schema and stores messages under _errors (configurable via errorsKey), allowing a node like items to carry both its own array minLength error and nested child errors at items.0.sku.',
        code: {
          title: 'forms.ts',
          content: `import { toFirstFieldError, toNestedErrors } from 'valibot-validation-error';

const first = toFirstFieldError(result.issues, { rootKey: '$form' });
// {
//   email: 'Invalid email',
//   items: 'Invalid length: Expected >=2 but received 1',
//   'items[0].sku': 'Invalid length: Expected >=4 but received 1',
// }

const nested = toNestedErrors(result.issues);
// {
//   email: { _errors: ['Invalid email', 'Invalid length: Expected >=12 but received 3'] },
//   items: {
//     _errors: ['Invalid length: Expected >=2 but received 1'],
//     '0': { sku: { _errors: ['Invalid length: Expected >=4 but received 1'] } },
//   },
// }`,
        },
      },
      {
        id: 'prototype-pollution',
        heading: 'Prototype-Pollution Hardening',
        body: 'When validating v.record(v.string(), ...) against untrusted JSON, payloads can contain keys like __proto__, constructor, prototype, toString, or hasOwnProperty. All structured helpers use Object.prototype.hasOwnProperty checks and Object.defineProperty so dangerous keys become safe own data properties and never pollute Object.prototype.',
      },
    ],
  },
  {
    slug: 'privacy-and-security',
    title: 'Privacy & Security',
    category: 'Security',
    summary:
      'Prevent leaking passwords, tokens, and PII with privacy-by-default redaction and selective redactPaths wildcards.',
    sections: [
      {
        id: 'privacy-by-default',
        heading: 'Privacy by Default',
        body: 'Raw Valibot messages frequently embed user input (for example, Invalid email: Received "my-secret"). By default (includeReceived: false), valibot-validation-error strips or replaces literal values with safe type names while keeping non-sensitive count actions intact.',
        table: {
          headers: ['Case', 'Raw Valibot', 'Default (includeReceived: false)'],
          rows: [
            ['email', 'Invalid email: Received "secret"', 'Invalid email'],
            [
              'number',
              'Invalid type: Expected number but received "secret"',
              'Invalid type: Expected number but received string',
            ],
            [
              'minValue(18)',
              'Invalid value: Expected >=18 but received 13',
              'Invalid value: Expected >=18 but received number',
            ],
            [
              'minLength(8)',
              'Invalid length: Expected >=8 but received 3',
              'Invalid length: Expected >=8 but received 3',
            ],
          ],
        },
      },
      {
        id: 'redact-paths',
        heading: 'Selective redactPaths (v1.1.0)',
        body: 'When debugging with includeReceived: true, pass redactPaths to ensure sensitive fields stay redacted across formatted strings, toJSON(), structured outputs, RFC 9457 Problem Details, and CLI output.',
        bullets: [
          "Exact paths: 'password', 'auth.token'",
          "Single-segment wildcards: 'auth.*', 'users[*].ssn'",
          "Deep wildcards: '**.apiKey'",
          'Regular expressions: /^x-api-key$/i',
          'Predicate function: (path, issue) => Boolean(path?.includes("secret"))',
        ],
        code: {
          title: 'redact.ts',
          content: `const err = fromResult(result, {
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.apiKey'],
});

// Safe for structured logs:
console.log(JSON.stringify(err.toJSON({ includeReceived: true, redactPaths: ['password'] })));`,
        },
      },
      {
        id: 'safe-json',
        heading: 'BigInt & Circular Reference Safety',
        body: 'ValidationError.prototype.toJSON() never serializes raw issue.input or non-serializable issue.requirement functions, so JSON.stringify(err) will never throw on BigInt values or circular objects.',
      },
    ],
  },
  {
    slug: 'path-formatting',
    title: 'Path Formatting',
    category: 'Core API',
    summary:
      'Format all 5 Valibot IssuePathItem types into dot, bracket, or RFC 6901 JSON Pointer notation.',
    sections: [
      {
        id: 'formats',
        heading: 'Built-in Path Formats',
        body: "formatPath handles object, array, map, set, and unknown path items, symbol keys, special characters, and origin: 'key' disambiguation.",
        table: {
          headers: ['pathFormat', 'Example (meta, "content-type", 0, "a/b~c")'],
          rows: [
            ["'dot' (default)", 'meta["content-type"][0]["a/b~c"]'],
            ["'bracket'", '["meta"]["content-type"][0]["a/b~c"]'],
            ["'pointer' (RFC 6901)", '/meta/content-type/0/a~1b~0c'],
          ],
        },
      },
      {
        id: 'custom-path',
        heading: 'Custom Path Formatter',
        body: 'Supply formatPath(path, issue) to override notation completely. Returning undefined or "" omits the path segment for that issue.',
        code: {
          title: 'path.ts',
          content: `import { formatPath, fromResult } from 'valibot-validation-error';

const pointer = formatPath(issue.path, 'pointer');

const err = fromResult(result, {
  formatPath: (path) => path.map((p) => String(p.key)).join(' → '),
});`,
        },
      },
    ],
  },
  {
    slug: 'subpaths',
    title: 'Optional Subpaths',
    category: 'Ecosystem',
    summary:
      'Use Standard Schema v1, RFC 9457 HTTP Problem Details, ANSI CLI formatting, and i18n presets as opt-in imports.',
    sections: [
      {
        id: 'standard-schema',
        heading: 'valibot-validation-error/standard-schema',
        body: 'Format Standard Schema v1 results from any compatible validator (Valibot, Zod, ArkType, etc.) without installing valibot.',
        code: {
          title: 'standard.ts',
          content: `import { fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const err = fromStandardResult(result);`,
        },
      },
      {
        id: 'http',
        heading: 'valibot-validation-error/http (RFC 9457)',
        body: 'Convert validation failures into RFC 9457 Problem Details objects with RFC 6901 JSON Pointers, optional extension members (with reserved-key protection), automatic errors[] deduplication, and toProblemDetailsResponse() returning a standard Fetch API Response.',
        code: {
          title: 'route.ts',
          content: `import {
  PROBLEM_JSON_CONTENT_TYPE,
  toProblemDetails,
  toProblemDetailsResponse,
} from 'valibot-validation-error/http';

// Return a Fetch API Response directly (Next.js App Router, Hono, Workers, Bun, Deno)
return toProblemDetailsResponse(result.issues, {
  status: 422,
  instance: req.url,
  extensions: { requestId: 'req_123' },
  headers: { 'x-request-id': 'req_123' },
});`,
        },
      },
      {
        id: 'cli',
        heading: 'valibot-validation-error/cli',
        body: 'Zero-dependency terminal pretty-printer with automatic NO_COLOR, FORCE_COLOR, and process.stdout.isTTY detection. In v1.1.0, formatCliError also accepts SafeParseResult directly (returning "" on success) and supports groupByPath.',
        code: {
          title: 'cli.ts',
          content: `import { formatCliError } from 'valibot-validation-error/cli';

console.error(
  formatCliError(result, {
    groupByPath: true,
    showMetadata: true,
  }),
);`,
        },
      },
      {
        id: 'i18n',
        heading: 'valibot-validation-error/i18n',
        body: 'Tree-shakeable connector and overflow presets for en, de, es, fr, pt, ja, zh, and fa complementing @valibot/i18n.',
        code: {
          title: 'i18n.ts',
          content: `import { createFormatter } from 'valibot-validation-error';
import { createLocalizedMessageBuilder, de } from 'valibot-validation-error/i18n';

// Single locale for minimal bundle size:
const fmt = createFormatter(de);

// Or resolve dynamically from any BCP-47 tag (falls back to en):
const builder = createLocalizedMessageBuilder('fa-IR');`,
        },
      },
    ],
  },
  {
    slug: 'framework-recipes',
    title: 'Framework Recipes',
    category: 'Guides',
    summary:
      'Drop-in handlers for Next.js App Router, Hono, Express, Fastify, React forms, and CLI tools.',
    sections: [
      {
        id: 'nextjs',
        heading: 'Next.js App Router',
        body: 'Return a standards-compliant application/problem+json Response directly from any Route Handler.',
        code: {
          title: 'app/api/orders/route.ts',
          content: `import * as v from 'valibot';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

export async function POST(req: Request) {
  const body = await req.json();
  const result = v.safeParse(OrderSchema, body);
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
        heading: 'Hono Error Handler',
        body: 'Use cross-realm type guards inside app.onError to return RFC 9457 Problem Details.',
        code: {
          title: 'hono.ts',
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
        heading: 'Express Middleware',
        body: 'Centralize validation error responses inside a single Express error middleware.',
        code: {
          title: 'express.ts',
          content: `import { isValiErrorLike, isValidationErrorLike } from 'valibot-validation-error';
import { PROBLEM_JSON_CONTENT_TYPE, toProblemDetails } from 'valibot-validation-error/http';

export function errorMiddleware(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (isValiErrorLike(err) || isValidationErrorLike(err)) {
    const problem = toProblemDetails(err, { status: 400, instance: req.originalUrl });
    res.status(problem.status).type(PROBLEM_JSON_CONTENT_TYPE).json(problem);
    return;
  }
  next(err);
}`,
        },
      },
    ],
  },
  {
    slug: 'migration-from-zod',
    title: 'Migrating from zod-validation-error',
    category: 'Guides',
    summary:
      'Side-by-side mapping of APIs and defaults when moving from zod-validation-error to valibot-validation-error.',
    sections: [
      {
        id: 'mapping',
        heading: 'API Mapping Table',
        body: 'Most concepts map directly, with Valibot v1 native additions for safeParse, privacy, structured outputs, and configured formatters.',
        table: {
          headers: ['zod-validation-error', 'valibot-validation-error', 'Notes'],
          rows: [
            ['fromZodError(err, opts)', 'fromValiError(err, opts)', 'Preserves details and cause'],
            ['fromZodIssue(issue, opts)', 'fromValiIssue(issue, opts)', 'Single Valibot issue'],
            ['isZodErrorLike(err)', 'isValiErrorLike(err)', 'Cross-realm duck-typed guard'],
            ['forceTitleCase', 'capitalize', 'ASCII-safe; preserves acronyms & i18n'],
            ['—', 'fromResult(result, opts)', 'First-class v.safeParse narrowing'],
            ['—', 'createFormatter(opts)', 'Shared defaults & cached MessageBuilder'],
            ['—', 'includeReceived: false / redactPaths', 'Privacy-safe redaction by default'],
            [
              '—',
              'toFlat / toFieldErrors / toFirstFieldError / toNestedErrors',
              'Built-in form-ready outputs',
            ],
            ['—', 'toProblemDetails / toProblemDetailsResponse', 'RFC 9457 JSON & Fetch Response'],
          ],
        },
      },
    ],
  },
];
