export type ExampleCategory =
  'All' | 'Forms' | 'HTTP APIs' | 'CLI' | 'Privacy' | 'i18n' | 'Standard Schema';

export interface ExampleItem {
  id: string;
  title: string;
  category: Exclude<ExampleCategory, 'All'>;
  description: string;
  presetId?: string;
  code: string;
  preview: string;
}

export const EXAMPLE_CATEGORIES: ExampleCategory[] = [
  'All',
  'Privacy',
  'Forms',
  'HTTP APIs',
  'CLI',
  'i18n',
  'Standard Schema',
];

export const EXAMPLES: ExampleItem[] = [
  {
    id: 'privacy-signup',
    title: 'Privacy-Safe Signup Errors',
    category: 'Privacy',
    presetId: 'signup-privacy',
    description:
      'Strip raw emails, passwords, and tokens from error messages while preserving helpful length counts.',
    code: `import { fromResult } from 'valibot-validation-error';

const err = fromResult(v.safeParse(SignupSchema, payload));
console.error(err.toString());`,
    preview: `Validation error: Invalid email at "email"; Invalid length: Expected >=10 but received 5 at "password"; Invalid value: Expected >=18 but received number at "age"`,
  },
  {
    id: 'selective-redact',
    title: 'Selective redactPaths + createFormatter',
    category: 'Privacy',
    presetId: 'selective-redaction',
    description:
      'Turn on includeReceived: true for debugging non-sensitive fields while force-redacting secrets with wildcards.',
    code: `import { createFormatter } from 'valibot-validation-error';

const fmt = createFormatter({
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.apiKey'],
});
const err = fmt.fromResult(result);`,
    preview: `Debug validation: Invalid email: Received "visible-debug@" at "username"; Invalid email at "password"; Invalid email at "auth.token"`,
  },
  {
    id: 'form-first-error',
    title: 'Inline React / Vue Form Errors',
    category: 'Forms',
    presetId: 'nested-order',
    description:
      'Map each field path to a single inline error string with toFirstFieldError, or keep arrays with toFieldErrors.',
    code: `import { toFirstFieldError } from 'valibot-validation-error';

const errors = toFirstFieldError(result.issues, { rootKey: '$form' });`,
    preview: `{
  "customer.email": "Invalid email",
  "items": "Invalid length: Expected >=2 but received 1",
  "items[0].sku": "Invalid length: Expected >=4 but received 1"
}`,
  },
  {
    id: 'nested-tree',
    title: 'Schema-Mirrored Nested Error Tree',
    category: 'Forms',
    presetId: 'nested-order',
    description:
      'Preserve container-level errors alongside nested child errors using toNestedErrors.',
    code: `import { toNestedErrors } from 'valibot-validation-error';

const tree = toNestedErrors(result.issues);`,
    preview: `{
  "_errors": ["Order total mismatch"],
  "items": {
    "_errors": ["Invalid length: Expected >=2 but received 1"],
    "0": { "sku": { "_errors": ["Invalid length: Expected >=4 but received 1"] } }
  }
}`,
  },
  {
    id: 'nextjs-problem-response',
    title: 'Next.js / Hono RFC 9457 Response',
    category: 'HTTP APIs',
    presetId: 'http-rfc9457',
    description:
      'Return a Fetch API Response with application/problem+json, RFC 6901 JSON Pointers, and custom extensions.',
    code: `import { toProblemDetailsResponse } from 'valibot-validation-error/http';

return toProblemDetailsResponse(result.issues, {
  status: 422,
  instance: '/api/v1/webhooks',
  extensions: { requestId: 'req_demo_01' },
});`,
    preview: `{
  "type": "about:blank",
  "title": "Validation Failed",
  "status": 422,
  "detail": "Invalid URL at /endpoint; Invalid type... at /meta/a~1b~0c",
  "instance": "/api/v1/webhooks",
  "requestId": "req_demo_01",
  "errors": [{ "pointer": "/endpoint", "message": "Invalid URL" }]
}`,
  },
  {
    id: 'cli-grouped',
    title: 'Grouped CLI Diagnostics',
    category: 'CLI',
    presetId: 'cli-diagnostics',
    description:
      'Group multiple issues per field under one heading with optional [kind/type] metadata and NO_COLOR support.',
    code: `import { formatCliError } from 'valibot-validation-error/cli';

console.error(formatCliError(result, {
  groupByPath: true,
  showMetadata: true,
}));`,
    preview: `✖ Validation failed (5 issues)
  • password
    - Invalid length: Expected >=12 but received 4 [validation/min_length]
    - Must contain an uppercase letter [validation/regex]
    - Must contain a symbol [validation/regex]
  • port: Invalid value: Expected >=1024 but received number [validation/min_value]`,
  },
  {
    id: 'i18n-de-fa',
    title: 'Localized Connectors & Overflow (8 Locales)',
    category: 'i18n',
    presetId: 'i18n-multilingual',
    description:
      'Import individual locale presets (en, de, es, fr, pt, ja, zh, fa) for tree-shaken localized separators.',
    code: `import { createFormatter } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

const fmt = createFormatter({ ...de, maxIssuesInMessage: 2 });
console.error(fmt.fromResult(result).toString());`,
    preview: `Validierungsfehler: Invalid email bei "email"; Invalid length: Expected >=3 but received 1 bei "name"; ...und 1 weiterer Fehler`,
  },
  {
    id: 'standard-schema-ex',
    title: 'Standard Schema v1 (Zero Valibot Import)',
    category: 'Standard Schema',
    description:
      'Format Standard Schema v1 validation results from any compliant validator with privacy redaction by default and without installing valibot.',
    code: `import { fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const err = fromStandardResult(result);
if (err) console.error(err.toFieldErrors());`,
    preview: `{
  "email": ["Invalid email"],
  "tags[0]": ["Expected non-empty string"]
}`,
  },
  {
    id: 'unwrap-and-assert',
    title: 'unwrapResult & assertValid (Control Flow)',
    category: 'Privacy',
    description:
      'Unwrap typed output directly or narrow a SafeParseResult in-place while throwing a privacy-safe ValidationError on failure.',
    code: `import * as v from 'valibot';
import { assertValid, unwrapResult } from 'valibot-validation-error';

const user = unwrapResult(v.safeParse(UserSchema, payload), {
  prefix: 'Invalid signup',
});

const res = v.safeParse(ConfigSchema, env);
assertValid(res, { prefix: 'Bad env' });
console.log(res.output.PORT);`,
    preview: `ValidationError: Invalid signup: Invalid email at "email"`,
  },
  {
    id: 'merge-validation-errors',
    title: 'Merge params, query & body Errors',
    category: 'HTTP APIs',
    description:
      'Validate multiple request segments independently and combine all issues into one ValidationError with immutable path prefixes.',
    code: `import { mergeValidationErrors } from 'valibot-validation-error';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

const merged = mergeValidationErrors({
  params: v.safeParse(ParamsSchema, req.params),
  query: v.safeParse(QuerySchema, req.query),
  body: v.safeParse(BodySchema, req.body),
});

if (merged) {
  return toProblemDetailsResponse(merged, { status: 422, instance: req.url });
}`,
    preview: `{
  "status": 422,
  "detail": "Invalid UUID at /params/id; Invalid type: Expected number but received string at /query/limit"
}`,
  },
  {
    id: 'http-formatter-factory',
    title: 'Reusable createHttpFormatter & Field Lookups',
    category: 'HTTP APIs',
    description:
      'Configure RFC 9457 type URI, default status, headers, and extensions once, and check individual fields ergonomically.',
    code: `import { getFieldError, hasFieldError } from 'valibot-validation-error';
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
    preview: `Invalid email`,
  },
];
