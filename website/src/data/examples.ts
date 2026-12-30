import type { CodeSample } from './docs.ts';

export type ExampleCategory =
  'All' | 'Forms' | 'API responses' | 'Terminal' | 'Privacy' | 'Languages' | 'Standard Schema';

export interface ExampleItem {
  id: string;
  title: string;
  category: Exclude<ExampleCategory, 'All'>;
  description: string;
  presetId?: string;
  code: CodeSample;
  preview: CodeSample;
}

export const EXAMPLE_CATEGORIES: ExampleCategory[] = [
  'All',
  'Privacy',
  'Forms',
  'API responses',
  'Terminal',
  'Languages',
  'Standard Schema',
];

export const EXAMPLES: ExampleItem[] = [
  {
    id: 'privacy-signup',
    title: 'Sign-up errors without the typed values',
    category: 'Privacy',
    presetId: 'signup-privacy',
    description:
      'Strip raw emails, passwords, and tokens from error messages while preserving helpful length counts.',
    code: {
      title: 'usage.ts',
      content: `import { fromResult } from 'valibot-validation-error';

const err = fromResult(v.safeParse(SignupSchema, payload));
console.error(err.toString());`,
    },
    preview: {
      title: 'Output',
      content: `Validation error: Invalid email at "email"; Invalid length: Expected >=10 but received 5 at "password"; Invalid value: Expected >=18 but received number at "age"`,
    },
  },
  {
    id: 'selective-redact',
    title: 'Hide chosen fields while debugging',
    category: 'Privacy',
    presetId: 'selective-redaction',
    description:
      'Turn on includeReceived: true for debugging non-sensitive fields while force-redacting secrets with wildcards.',
    code: {
      title: 'usage.ts',
      content: `import { createFormatter } from 'valibot-validation-error';

const fmt = createFormatter({
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.apiKey'],
});
const err = fmt.fromResult(result);`,
    },
    preview: {
      title: 'Output',
      content: `Debug validation: Invalid email: Received "visible-debug@" at "username"; Invalid email at "password"; Invalid email at "auth.token"`,
    },
  },
  {
    id: 'form-first-error',
    title: 'One message per form field',
    category: 'Forms',
    presetId: 'nested-order',
    description:
      'Map each field path to a single inline error string with toFirstFieldError, or keep arrays with toFieldErrors.',
    code: {
      title: 'usage.ts',
      content: `import { toFirstFieldError } from 'valibot-validation-error';

const errors = toFirstFieldError(result.issues, { rootKey: '$form' });`,
    },
    preview: {
      title: 'Output',
      language: 'json',
      content: `{
  "customer.email": "Invalid email",
  "items": "Invalid length: Expected >=2 but received 1",
  "items[0].sku": "Invalid length: Expected >=4 but received 1"
}`,
    },
  },
  {
    id: 'nested-tree',
    title: 'Error tree that mirrors your schema',
    category: 'Forms',
    presetId: 'nested-order',
    description:
      'Preserve container-level errors alongside nested child errors using toNestedErrors.',
    code: {
      title: 'usage.ts',
      content: `import { toNestedErrors } from 'valibot-validation-error';

const tree = toNestedErrors(result.issues);`,
    },
    preview: {
      title: 'Output',
      language: 'json',
      content: `{
  "_errors": ["Order total mismatch"],
  "items": {
    "_errors": ["Invalid length: Expected >=2 but received 1"],
    "0": { "sku": { "_errors": ["Invalid length: Expected >=4 but received 1"] } }
  }
}`,
    },
  },
  {
    id: 'nextjs-problem-response',
    title: 'API response in Next.js or Hono',
    category: 'API responses',
    presetId: 'http-rfc9457',
    description:
      'Return a Fetch API Response with application/problem+json, RFC 6901 JSON Pointers, and custom extensions.',
    code: {
      title: 'usage.ts',
      content: `import { toProblemDetailsResponse } from 'valibot-validation-error/http';

return toProblemDetailsResponse(result.issues, {
  status: 422,
  instance: '/api/v1/webhooks',
  extensions: { requestId: 'req_demo_01' },
});`,
    },
    preview: {
      title: 'Output',
      language: 'json',
      content: `{
  "type": "about:blank",
  "title": "Validation Failed",
  "status": 422,
  "detail": "Invalid URL at /endpoint; Invalid type... at /meta/a~1b~0c",
  "instance": "/api/v1/webhooks",
  "requestId": "req_demo_01",
  "errors": [{ "pointer": "/endpoint", "message": "Invalid URL" }]
}`,
    },
  },
  {
    id: 'cli-grouped',
    title: 'Terminal output grouped by field',
    category: 'Terminal',
    presetId: 'cli-diagnostics',
    description:
      'Group multiple issues per field under one heading with optional [kind/type] metadata and NO_COLOR support.',
    code: {
      title: 'usage.ts',
      content: `import { formatCliError } from 'valibot-validation-error/cli';

console.error(formatCliError(result, {
  groupByPath: true,
  showMetadata: true,
}));`,
    },
    preview: {
      title: 'Output',
      content: `✖ Validation failed (5 issues)
  • password
    - Invalid length: Expected >=12 but received 4 [validation/min_length]
    - Must contain an uppercase letter [validation/regex]
    - Must contain a symbol [validation/regex]
  • port: Invalid value: Expected >=1024 but received number [validation/min_value]`,
    },
  },
  {
    id: 'i18n-de-fa',
    title: 'Messages in another language',
    category: 'Languages',
    presetId: 'i18n-multilingual',
    description:
      'Import one of 16 presets for the connecting words. Pair it with @valibot/i18n to translate the messages themselves.',
    code: {
      title: 'usage.ts',
      content: `import { createFormatter } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

const fmt = createFormatter({ ...de, maxIssuesInMessage: 2 });
console.error(fmt.fromResult(result).toString());`,
    },
    preview: {
      title: 'Output',
      content: `Validierungsfehler: Invalid email bei "email"; Invalid length: Expected >=3 but received 1 bei "name"; ...und 1 weiterer Fehler`,
    },
  },
  {
    id: 'standard-schema-ex',
    title: 'Any Standard Schema library',
    category: 'Standard Schema',
    description:
      'Format Standard Schema v1 validation results from any compliant validator with privacy redaction by default and without installing valibot.',
    code: {
      title: 'usage.ts',
      content: `import { fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const err = fromStandardResult(result);
if (err) console.error(err.toFieldErrors());`,
    },
    preview: {
      title: 'Output',
      language: 'json',
      content: `{
  "email": ["Invalid email"],
  "tags[0]": ["Expected non-empty string"]
}`,
    },
  },
  {
    id: 'unwrap-and-assert',
    title: 'Throw a clean error on failure',
    category: 'Privacy',
    description:
      'Unwrap typed output directly or narrow a SafeParseResult in-place while throwing a privacy-safe ValidationError on failure.',
    code: {
      title: 'usage.ts',
      content: `import * as v from 'valibot';
import { assertValid, unwrapResult } from 'valibot-validation-error';

const user = unwrapResult(v.safeParse(UserSchema, payload), {
  prefix: 'Invalid signup',
});

const res = v.safeParse(ConfigSchema, env);
assertValid(res, { prefix: 'Bad env' });
console.log(res.output.PORT);`,
    },
    preview: {
      title: 'Output',
      content: `ValidationError: Invalid signup: Invalid email at "email"`,
    },
  },
  {
    id: 'merge-validation-errors',
    title: 'Merge params, query and body errors',
    category: 'API responses',
    description:
      'Validate multiple request segments independently and combine all issues into one ValidationError with immutable path prefixes.',
    code: {
      title: 'usage.ts',
      content: `import { mergeValidationErrors } from 'valibot-validation-error';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

const merged = mergeValidationErrors({
  params: v.safeParse(ParamsSchema, req.params),
  query: v.safeParse(QuerySchema, req.query),
  body: v.safeParse(BodySchema, req.body),
});

if (merged) {
  return toProblemDetailsResponse(merged, { status: 422, instance: req.url });
}`,
    },
    preview: {
      title: 'Output',
      language: 'json',
      content: `{
  "status": 422,
  "detail": "Invalid UUID at /params/id; Invalid type: Expected number but received string at /query/limit"
}`,
    },
  },
  {
    id: 'http-formatter-factory',
    title: 'Shared settings for every API error',
    category: 'API responses',
    description:
      'Configure RFC 9457 type URI, default status, headers, and extensions once, and check individual fields ergonomically.',
    code: {
      title: 'usage.ts',
      content: `import { getFieldError, hasFieldError } from 'valibot-validation-error';
import { createHttpFormatter } from 'valibot-validation-error/http';

const httpErr = createHttpFormatter({
  type: 'https://api.example.com/errors/validation',
  status: 422,
  headers: { 'x-api-version': '1' },
  extensions: { service: 'orders' },
});

if (hasFieldError(result, 'email')) {
  console.log(getFieldError(result, 'email'));
}
return httpErr.toProblemDetailsResponse(result, { instance: '/orders' });`,
    },
    preview: { title: 'Output', content: `Invalid email` },
  },
  {
    id: 'nested-lookups',
    title: 'Check a whole form step',
    category: 'Forms',
    description:
      'With includeNested, a lookup for address also covers address.zip and every other field below it.',
    code: {
      title: 'usage.ts',
      content: `import { getFieldErrors, hasFieldError } from 'valibot-validation-error';

hasFieldError(result, 'address'); // only errors on address itself
hasFieldError(result, 'address', { includeNested: true });
getFieldErrors(result, 'address', { includeNested: true });`,
    },
    preview: {
      title: 'Output',
      language: 'json',
      content: `["Invalid length: Expected !0 but received string", "Invalid key: Expected "zip" but received undefined"]`,
    },
  },
  {
    id: 'parse-standard',
    title: 'Parse with any schema library',
    category: 'Standard Schema',
    description:
      'parseStandard returns typed output or throws a ValidationError. It handles sync and async schemas.',
    code: {
      title: 'usage.ts',
      content: `import { parseStandard } from 'valibot-validation-error/standard-schema';

const user = await parseStandard(UserSchema, await request.json());`,
    },
    preview: { title: 'Output', content: `Validation error: Invalid email at "email"` },
  },
];
