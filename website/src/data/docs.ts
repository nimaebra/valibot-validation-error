export interface CodeSample {
  title: string;
  content: string;
  language?: string;
  /** Highlighted markup, added at build time. */
  html?: string;
}

export interface DocSection {
  id: string;
  heading: string;
  body: string;
  bullets?: string[];
  /** Headed lists with one level of nesting, used by the changelog. */
  groups?: {
    heading: string;
    intro?: string;
    items: { text: string; children: string[] }[];
  }[];
  code?: CodeSample;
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
    title: 'Getting started',
    category: 'Start here',
    summary: 'Install the package and turn your first Valibot error into a clear message.',
    sections: [
      {
        id: 'installation',
        heading: 'Installation',
        body: '`valibot-validation-error` has zero runtime dependencies, dual ESM + CJS output, full TypeScript declarations, requires Node `>=20`, and treats `valibot` (`^1.0.0`) as an optional peer dependency (not needed if you only use `./standard-schema`).',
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
        heading: 'With v.safeParse',
        body: '`fromResult` accepts a Valibot `SafeParseResult` directly and returns a typed `ValidationError` on failure or `null` on success, with TypeScript narrowing overloads built in. You can also use `unwrapResult` or `assertValid` to throw a privacy-safe `ValidationError` directly.',
        code: {
          title: 'signup.ts',
          content: `import * as v from 'valibot';
import { fromResult, unwrapResult } from 'valibot-validation-error';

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
}

// Or throw a privacy-safe ValidationError in one line:
const user = unwrapResult(result, { prefix: 'Invalid payload' });`,
        },
      },
      {
        id: 'try-catch',
        heading: 'With v.parse and try/catch',
        body: 'Wrap thrown `ValiError` instances with `fromError` or `fromValiError` while preserving the original `issues` array on `details` and the thrown error on `cause`.',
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
        heading: 'Bundle sizes',
        body: 'Every subpath is opt-in and marked `sideEffects: false`. Sizes are minified and gzipped, measured for version {{version}} when this page was built.',
        table: {
          headers: ['Import', 'Size', 'Notes'],
          rows: [
            [
              'Only `fromValiError`',
              '{{size.minimal}}',
              'Everything else is removed by your bundler',
            ],
            [
              '`valibot-validation-error`',
              '{{size.core}}',
              'All converters, field maps, lookups and `createFormatter`',
            ],
            ['`/standard-schema`', '{{size.standardSchema}}', 'Works without `valibot` installed'],
            ['`/http`', '{{size.http}}', 'API responses'],
            ['`/cli`', '{{size.cli}}', 'Terminal output'],
            ['`/i18n`, one language', '{{size.oneLocale}}', 'Includes `createMessageBuilder`'],
            [
              '`/i18n`, language chosen at runtime',
              '{{size.allLocales}}',
              'Includes all 16 languages',
            ],
          ],
        },
      },
    ],
  },
  {
    slug: 'vs-valibot-builtins',
    title: 'Compared with v.flatten',
    category: 'Start here',
    summary:
      'Valibot has `v.flatten` and `v.summarize` built in. See when they are enough and what this library adds.',
    sections: [
      {
        id: 'when-builtins',
        heading: 'When the built-ins are enough',
        body: 'Valibot v1 ships lightweight `v.flatten()` and `v.summarize()` functions that cover simple scripts and prototypes with zero extra packages. If you only validate trusted internal data and never return error payloads over HTTP, built-ins may be all you need.',
      },
      {
        id: 'feature-matrix',
        heading: 'Side by side',
        body: 'Try the **Compare** tab inside the [Playground](/playground) to inspect `fromResult()`, `v.summarize()`, and `v.flatten()` live on any schema.',
        table: {
          headers: ['Capability', 'v.flatten / v.summarize', 'valibot-validation-error'],
          rows: [
            [
              'Privacy redaction by default',
              'No — leaks raw input literals',
              'Yes (`includeReceived: false`) + wildcard `redactPaths`',
            ],
            [
              'Configured reusable formatter',
              'No',
              'Yes (`createFormatter`, `createHttpFormatter`, `createCliFormatter`)',
            ],
            [
              'Control-flow helpers',
              'No',
              '`unwrapResult`, `assertValid`, `mergeValidationErrors`',
            ],
            [
              'Inline single-error map & lookups',
              'No (arrays only)',
              '`toFirstFieldError`, `getFieldError`, `hasFieldError`',
            ],
            ['Schema-mirrored nested tree', 'No', '`toNestedErrors` (container + child errors)'],
            [
              'Prototype-pollution hardening',
              'Partial',
              'Yes (`hasOwnProperty` + `Object.defineProperty`)',
            ],
            [
              'RFC 9457 HTTP Problem Details',
              'No',
              '`toProblemDetails` & `toProblemDetailsResponse`',
            ],
            [
              'RFC 6901 JSON Pointers & bracket paths',
              'Dot path only',
              '`dot`, `bracket`, `pointer`, or custom `formatPath`',
            ],
            [
              'ANSI CLI pretty-printer',
              'Plain text only',
              '`formatCliError` with `NO_COLOR`, `groupByPath`, metadata',
            ],
            ['Standard Schema v1 adapter', 'No', '`./standard-schema` (zero Valibot dependency)'],
            [
              'Localized connectors & overflow',
              'No',
              '16 tree-shakeable presets complementing `@valibot/i18n`',
            ],
          ],
        },
      },
      {
        id: 'privacy-diff',
        heading: 'The same error, both ways',
        body: 'On a failed email check with `"my-secret-password"`, `v.summarize()` echoes the raw input string directly into your logs, whereas `valibot-validation-error` strips it automatically.',
        code: {
          title: 'compare.ts',
          content: `// Valibot built-in:
v.summarize(result.issues);
// × Invalid email: Received "my-secret-password"
//   → at email

// valibot-validation-error (default includeReceived: false):
fromResult(result).toString();
// Validation error: Invalid email at "email"`,
        },
      },
    ],
  },
  {
    slug: 'converters-and-formatter',
    title: 'Converting errors',
    category: 'Use it',
    summary:
      'Turn a result, a thrown error or a list of issues into one `ValidationError`, merge several results, or set defaults once.',
    sections: [
      {
        id: 'converters',
        heading: 'Converters',
        body: 'Import only the converter you need for minimal bundle footprint.',
        table: {
          headers: ['Export', 'Input', 'Return Type'],
          rows: [
            ['`fromValiError(err, opts?)`', '`ValiErrorLike<TIssue>`', '`ValidationError<TIssue>`'],
            ['`fromValiIssue(issue, opts?)`', '`TIssue`', '`ValidationError<TIssue>`'],
            ['`fromIssues(issues, opts?)`', '`readonly TIssue[]`', '`ValidationError<TIssue>`'],
            [
              '`fromResult(result, opts?)`',
              '`SafeParseResultLike<TIssue>`',
              '`ValidationError<TIssue> | null`',
            ],
            ['`fromError(error, opts?)`', '`unknown`', '`ValidationError`'],
            ['`toValidationError(opts?)`', '`opts?`', '`(error: unknown) => ValidationError`'],
            [
              '`unwrapResult(result, opts?)`',
              '`SafeParseResult`',
              '`TOutput` (throws `ValidationError` on failure)',
            ],
            [
              '`assertValid(result, opts?)`',
              '`SafeParseResult`',
              '`asserts result is { success: true; output }`',
            ],
            [
              '`mergeValidationErrors(sources, opts?)`',
              'Array or keyed record of `IssueSource`',
              '`ValidationError | null`',
            ],
          ],
        },
      },
      {
        id: 'merge-errors',
        heading: 'Merge several results',
        body: '`mergeValidationErrors` combines any mix of `SafeParseResult`, `ValidationError`, `ValiError`, raw `issues[]`, or `null`/`undefined`. Pass a record like `{ params, query, body }` to immutably prepend each key as a leading path segment.',
        code: {
          title: 'merge.ts',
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
      },
      {
        id: 'create-formatter',
        heading: 'Set defaults once with createFormatter',
        body: '`createFormatter` binds shared defaults (`prefix`, locale preset, `redactPaths`, `pathFormat`, `unionStrategy`, `rootKey`, `errorsKey`) once at startup and exposes every converter, control-flow helper, structured output, and field lookup with a cached `MessageBuilder`.',
        code: {
          title: 'lib/validation.ts',
          content: `import { createFormatter, type ValidationErrorFormatter } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

export const validator: ValidationErrorFormatter = createFormatter({
  ...de,
  prefix: 'API-Fehler',
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn'],
  fallbackMessage: 'Unbekannter Validierungsfehler',
  rootKey: '$form',
  errorsKey: 'messages',
});

// Reuse across routes, services, and forms:
const err = validator.fromResult(result);
const emailErr = validator.getFieldError(result, 'email');
validator.assertValid(result);`,
        },
      },
      {
        id: 'type-guards',
        heading: 'Type guards',
        body: '`isValiErrorLike` and `isValidationErrorLike` use structural duck-typing instead of `instanceof`, so they remain safe across Node VM realms, iframes, and multiple installed package versions.',
        bullets: [
          '`isValidationError(error)`: strict `instanceof ValidationError` check.',
          '`isValidationErrorLike(error)`: cross-realm guard verifying `name === "ValibotValidationError"`, string `message`, and array `details`.',
          '`isValiErrorLike(error)`: cross-realm guard verifying `ValiError` name, message, and well-formed `issues` array.',
        ],
      },
    ],
  },
  {
    slug: 'formatting-options',
    title: 'Formatting options',
    category: 'Use it',
    summary: 'Change the prefix, separators, paths, issue limit and how unions are shown.',
    sections: [
      {
        id: 'options-reference',
        heading: 'All options',
        body: 'All converters and `createMessageBuilder` accept the same deterministic 6-stage pipeline options: sub-issue expansion, privacy redaction, ASCII-safe capitalization, path formatting, deduplication, and truncation with overflow summary.',
        table: {
          headers: ['Option', 'Type', 'Default', 'Description'],
          rows: [
            [
              '`prefix`',
              '`string | null`',
              "`'Validation error'`",
              'Prepended text. Pass `null` or `""` to omit.',
            ],
            ['`prefixSeparator`', '`string`', "`': '`", 'Separator between prefix and body.'],
            ['`issueSeparator`', '`string`', "`'; '`", 'Separator between formatted issues.'],
            [
              '`unionSeparator`',
              '`string`',
              "`' or '`",
              'Separator between collapsed union branches.',
            ],
            ['`maxIssuesInMessage`', '`number`', '`99`', 'Maximum issues included in message.'],
            [
              '`showOverflowCount`',
              '`boolean | (n) => string`',
              '`true`',
              'Appends `...and N more issue(s)` when truncated.',
            ],
            ['`includePath`', '`boolean`', '`true`', 'Appends formatted field paths.'],
            ['`pathFormat`', "`'dot' | 'bracket' | 'pointer'`", "`'dot'`", 'Path notation style.'],
            ['`pathSeparator`', '`string`', "`' at '`", 'Separator before path segment.'],
            [
              '`capitalize`',
              '`boolean`',
              '`true`',
              'Uppercases leading ASCII lowercase letters only.',
            ],
            ['`deduplicate`', '`boolean`', '`true`', 'Collapses duplicate formatted strings.'],
            [
              '`includeReceived`',
              '`boolean`',
              '`false`',
              'Opt in to raw received literal input values.',
            ],
            [
              '`redactPaths`',
              '`RedactPathsOption`',
              '`undefined`',
              'Force-redact matching paths even when `includeReceived` is `true`.',
            ],
            [
              '`unionStrategy`',
              "`'smart' | 'parent' | 'flatten'`",
              "`'smart'`",
              'How nested `issue.issues` are expanded.',
            ],
            ['`maxUnionDepth`', '`number`', '`5`', 'Cycle-safe recursion depth limit.'],
          ],
        },
      },
      {
        id: 'union-strategies',
        heading: 'Unions and variants',
        body: 'Composite Valibot issues (`union`, `variant`, `intersect`, and async variants) are expanded cleanly without duplicate noise.',
        bullets: [
          '`smart` (default): collapses simple schema-only unions into the parent message, groups same-path validation branches with ` or `, and expands distinct-path branches clearly.',
          '`parent`: renders only the top-level parent union message.',
          '`flatten`: recursively flattens all child issues into top-level entries.',
        ],
      },
      {
        id: 'custom-hook',
        heading: 'Format each issue yourself',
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
    slug: 'unions-and-variants',
    title: 'Unions and variants',
    category: 'Use it',
    summary: 'How errors inside `v.union` and `v.variant` are combined, and which path they get.',
    sections: [
      {
        id: 'paths',
        heading: 'Errors keep their full path',
        body: 'When a union sits inside an object or array, every error below it reports the path from the top of your input. The same paths appear in messages, field maps, API pointers and terminal output, and `redactPaths` matches them too.',
        code: {
          title: 'contact.ts',
          content: `const Schema = v.object({
  contact: v.union([
    v.object({
      type: v.literal('email'),
      address: v.pipe(v.string(), v.email()),
    }),
    v.object({
      type: v.literal('phone'),
      number: v.pipe(v.string(), v.minLength(7)),
    }),
  ]),
});

const result = v.safeParse(Schema, {
  contact: { type: 'email', address: 'ada@example' },
});

toFieldErrors(result);
// {
//   "contact.address": ["Invalid email"],
// }`,
        },
      },
      {
        id: 'before-1-3',
        heading: 'Changed in 1.3.0',
        body: 'Before 1.3.0, some errors inside a nested union lost part of their path. A field such as `x: v.union([v.string(), v.number()])` was reported under `_root` instead of `x`, a union inside an array could report `a` instead of `items[0].a`, and a union of objects could give one vague message instead of naming the fields. If your code or tests match on the old output, update them. Unions at the top of a schema keep the same field paths.',
      },
      {
        id: 'strategies',
        heading: 'Choose how branches are combined',
        body: 'Set `unionStrategy` on any function that formats a message.',
        table: {
          headers: ['Value', 'What you get'],
          rows: [
            [
              '`smart` (default)',
              'Joins branches that fail on the same path with "or", and lists the others separately',
            ],
            ['`parent`', 'Only the message of the union itself'],
            ['`flatten`', 'Every issue from every branch as its own entry'],
          ],
        },
      },
    ],
  },
  {
    slug: 'structured-outputs',
    title: 'Field errors and lookups',
    category: 'Use it',
    summary:
      'Turn a failed result into a message per field, an error tree, or the answer for one field.',
    sections: [
      {
        id: 'overview',
        heading: 'Choose a shape',
        body: 'Every structured helper accepts `IssueSource` (`ValidationError`, `ValiError`, `SafeParseResult`, or raw `issues[]`), tree-shakes independently, and returns empty values for successful `SafeParseResult` inputs.',
        table: {
          headers: ['Helper', 'Output Shape', 'Best For'],
          rows: [
            ['`toArray(input, opts?)`', '`string[]`', 'Alert banners and log lines'],
            [
              '`toFlat(input, opts?)`',
              '`{ root: string[], nested: Record<string, string[]> }`',
              'Separating form-level vs field-level errors',
            ],
            [
              '`toFieldErrors(input, opts?)`',
              '`Record<string, string[]>`',
              'Showing all errors per input',
            ],
            [
              '`toFirstFieldError(input, opts?)`',
              '`Record<string, string>`',
              'Single inline error message per input',
            ],
            [
              '`toNestedErrors(input, opts?)`',
              '`NestedValidationErrors`',
              'Complex nested forms & arrays with container errors',
            ],
            [
              '`getFieldError(input, path, opts?)`',
              '`string | undefined`',
              'Grabbing the first error for one field',
            ],
            [
              '`getFieldErrors(input, path, opts?)`',
              '`string[]`',
              'Grabbing all errors for one field',
            ],
            [
              '`hasFieldError(input, path, opts?)`',
              '`boolean`',
              'Quick boolean check for one field',
            ],
            [
              '`err.toJSON(opts?)`',
              '`ValidationErrorJSON`',
              'Structured logs & APIs (BigInt/circular safe)',
            ],
          ],
        },
      },
      {
        id: 'first-and-nested',
        heading: 'Form errors and single fields',
        body: '`toNestedErrors` mirrors your schema shape and stores messages under `_errors` (configurable via `errorsKey`), while `getFieldError` / `hasFieldError` let you query individual paths directly without allocating intermediate variables.',
        code: {
          title: 'forms.ts',
          content: `import {
  getFieldError,
  hasFieldError,
  toFirstFieldError,
  toNestedErrors,
} from 'valibot-validation-error';

if (hasFieldError(result, 'email')) {
  console.log(getFieldError(result, 'email')); // 'Invalid email'
}

const first = toFirstFieldError(result, { rootKey: '$form' });
const nested = toNestedErrors(result);`,
        },
      },
      {
        id: 'nested-lookups',
        heading: 'Look up a field and everything below it',
        body: 'By default a lookup matches one exact path. Add `includeNested` to cover everything under it, for example to mark a whole form step. `address` then matches `address.zip` and `address[0]`, but not `addressLine`. It works on `getFieldErrors`, `getFieldError`, `hasFieldError` and the versions on `createFormatter`.',
        code: {
          title: 'steps.ts',
          content: `import { getFieldErrors, hasFieldError } from 'valibot-validation-error';

const steps = ['account', 'address', 'payment'];
const failing = steps.filter((step) => hasFieldError(result, step, { includeNested: true }));

getFieldErrors(result, 'address', { includeNested: true });`,
        },
      },
      {
        id: 'prototype-pollution',
        heading: 'Untrusted keys',
        body: 'When validating `v.record(v.string(), ...)` against untrusted JSON, payloads can contain keys like `__proto__`, `constructor`, `prototype`, `toString`, or `hasOwnProperty`. All structured helpers and field lookups use `Object.prototype.hasOwnProperty` checks and `Object.defineProperty` so dangerous keys never pollute `Object.prototype`.',
      },
    ],
  },
  {
    slug: 'privacy-and-security',
    title: 'Privacy and security',
    category: 'Use it',
    summary:
      'Keep passwords, tokens and personal data out of messages, and know what this library does not cover.',
    sections: [
      {
        id: 'privacy-by-default',
        heading: 'Private by default',
        body: 'Raw Valibot messages frequently embed user input (for example, `Invalid email: Received "my-secret"`). By default (`includeReceived: false`), `valibot-validation-error` — including `./standard-schema` — strips or replaces literal values with safe type names while keeping count actions intact.',
        table: {
          headers: ['Case', 'Raw Valibot', 'Default (includeReceived: false)'],
          rows: [
            ['email', '`Invalid email: Received "secret"`', '`Invalid email`'],
            [
              'number',
              '`Invalid type: Expected number but received "secret"`',
              '`Invalid type: Expected number but received string`',
            ],
            [
              'minValue(18)',
              '`Invalid value: Expected >=18 but received 13`',
              '`Invalid value: Expected >=18 but received number`',
            ],
            [
              'minLength(8)',
              '`Invalid length: Expected >=8 but received 3`',
              '`Invalid length: Expected >=8 but received 3`',
            ],
          ],
        },
      },
      {
        id: 'redact-paths',
        heading: 'Hide chosen fields with redactPaths',
        body: 'When debugging with `includeReceived: true`, pass `redactPaths` to ensure sensitive fields stay redacted across formatted strings, `toJSON()`, structured outputs, RFC 9457 Problem Details, and CLI output. Bracketed keys such as `meta["api-key"]` match `**.api-key` automatically.',
        bullets: [
          "Exact paths: `'password'`, `'auth.token'`",
          "Single-segment wildcards: `'auth.*'`, `'users[*].ssn'`",
          "Deep wildcards: `'**.apiKey'`, `'**.api-key'`",
          'Regular expressions: `/^x-api-key$/i`',
          'Predicate function: `(path, issue) => Boolean(path?.includes("secret"))`',
        ],
        code: {
          title: 'redact.ts',
          content: `const err = fromResult(result, {
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.api-key'],
});

// Safe for structured logs:
console.log(JSON.stringify(err.toJSON({ includeReceived: true, redactPaths: ['password'] })));`,
        },
      },
      {
        id: 'limits',
        heading: 'What is not redacted',
        body: 'Redaction works on the messages Valibot writes itself. Text that you or a translation package wrote is shown exactly as written.',
        bullets: [
          'Custom messages, such as `v.email((issue) => ...)`: do not put `issue.input` or `issue.received` in them if the text can reach a user or a log.',
          'Translated messages, for example from `@valibot/i18n`: many include the received value. Check the ones you load, or write your own.',
          'Field names: paths are part of the output, so keys that users choose in a `v.record` do appear.',
          '`error.details` holds the original Valibot issues, including the input. Log `error.message` or `error.toJSON()` instead.',
        ],
      },
      {
        id: 'safe-json',
        heading: 'BigInt and circular values',
        body: '`ValidationError.prototype.toJSON()` never serializes raw `issue.input` or non-serializable `issue.requirement` functions, so `JSON.stringify(err)` will never throw on `BigInt` values or circular objects.',
      },
    ],
  },
  {
    slug: 'path-formatting',
    title: 'Path formats',
    category: 'Use it',
    summary:
      'Format all 5 Valibot `IssuePathItem` types into dot, bracket, or RFC 6901 JSON Pointer notation.',
    sections: [
      {
        id: 'formats',
        heading: 'Built-in formats',
        body: "`formatPath` handles `object`, `array`, `map`, `set`, and `unknown` path items, symbol keys, special characters, and `origin: 'key'` disambiguation.",
        table: {
          headers: ['pathFormat', 'Example (meta, "content-type", 0, "a/b~c")'],
          rows: [
            ["`'dot' (default)`", '`meta["content-type"][0]["a/b~c"]`'],
            ["`'bracket'`", '`["meta"]["content-type"][0]["a/b~c"]`'],
            ["`'pointer' (RFC 6901)`", '`/meta/content-type/0/a~1b~0c`'],
          ],
        },
      },
      {
        id: 'custom-path',
        heading: 'Your own format',
        body: 'Supply `formatPath(path, issue)` to override notation completely. Returning `undefined` or `""` omits the path segment for that issue.',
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
    title: 'Optional imports',
    category: 'Integrate',
    summary:
      'Add Standard Schema, API responses, terminal output or 16 languages, only when you need them.',
    sections: [
      {
        id: 'standard-schema',
        heading: 'Standard Schema',
        body: 'Format Standard Schema v1 results from any compatible validator (Valibot, Zod, ArkType, etc.) without installing `valibot`. Valibot issue details are kept, so default privacy redaction and `redactPaths` work identically to `fromResult`.',
        code: {
          title: 'standard.ts',
          content: `import { fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const err = fromStandardResult(result);`,
        },
      },
      {
        id: 'parse-standard',
        heading: 'Parse with any Standard Schema library',
        body: '`parseStandard` validates the input and returns typed output, or throws a `ValidationError`. It accepts any Standard Schema v1 schema and always returns a promise, so sync and async schemas work the same way.',
        code: {
          title: 'parse.ts',
          content: `import { parseStandard } from 'valibot-validation-error/standard-schema';

const user = await parseStandard(UserSchema, await request.json(), {
  prefix: 'Invalid user',
});`,
        },
      },
      {
        id: 'http',
        heading: 'API responses (RFC 9457)',
        body: 'Accepts any `IssueSource` (including `SafeParseResult`), supports `HeadersInit`-compatible `headers`, protects reserved core keys in `extensions`, deduplicates `errors[]`, and provides `createHttpFormatter(defaults)` for reusing shared config.',
        code: {
          title: 'route.ts',
          content: `import { createHttpFormatter } from 'valibot-validation-error/http';

const httpError = createHttpFormatter({
  type: 'https://api.example.com/errors/validation',
  status: 422,
  headers: { 'x-api-version': '1' },
  extensions: { service: 'orders' },
});

return httpError.toProblemDetailsResponse(result, {
  instance: req.url,
  extensions: { requestId: 'req_123' },
});`,
        },
      },
      {
        id: 'cli',
        heading: 'Terminal output',
        body: 'Zero-dependency terminal pretty-printer with automatic `NO_COLOR`, `FORCE_COLOR`, and `process.stdout.isTTY` detection, `groupByPath`, `locale` preset support (compatible with `./i18n`), and `createCliFormatter(defaults)`.',
        code: {
          title: 'cli.ts',
          content: `import { createCliFormatter } from 'valibot-validation-error/cli';
import { de } from 'valibot-validation-error/i18n';

const cli = createCliFormatter({
  locale: de,
  groupByPath: true,
  showMetadata: true,
});

console.error(cli.formatCliError(result));`,
        },
      },
      {
        id: 'i18n',
        heading: 'Languages',
        body: 'Tree-shakeable connector and overflow presets for **16 locales** complementing `@valibot/i18n`: `en`, `de`, `es`, `fr`, `pt`, `ja`, `zh`, `fa`, `ar`, `it`, `ko`, `nl`, `pl`, `ru`, `tr`, and `uk`.',
        code: {
          title: 'i18n.ts',
          content: `import { createMessageBuilder } from 'valibot-validation-error';
import { createLocalizedMessageBuilder, de } from 'valibot-validation-error/i18n';

// Single locale (only 180B extra over createMessageBuilder):
const format = createMessageBuilder(de);

// Or resolve dynamically from any BCP-47 tag (falls back to en):
const builder = createLocalizedMessageBuilder('ko-KR');`,
        },
      },
    ],
  },
  {
    slug: 'framework-recipes',
    title: 'Framework recipes',
    category: 'Integrate',
    summary: 'Error handlers for Next.js, Hono and Express that you can copy into your project.',
    sections: [
      {
        id: 'nextjs',
        heading: 'Next.js App Router',
        body: 'Return a standards-compliant `application/problem+json` Response directly from any Route Handler.',
        code: {
          title: 'app/api/orders/route.ts',
          content: `import * as v from 'valibot';
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

export async function POST(req: Request) {
  const result = v.safeParse(OrderSchema, await req.json());
  if (!result.success) {
    return toProblemDetailsResponse(result, {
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
        heading: 'Hono error handler',
        body: 'Use cross-realm type guards inside `app.onError` to return RFC 9457 Problem Details.',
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
        heading: 'Express middleware',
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
    title: 'Coming from zod-validation-error',
    category: 'Integrate',
    summary: 'Find the matching function and defaults when you move from `zod-validation-error`.',
    sections: [
      {
        id: 'mapping',
        heading: 'What maps to what',
        body: 'Most concepts map directly, with Valibot v1 native additions for `safeParse`, privacy, structured outputs, merging, and configured formatters.',
        table: {
          headers: ['zod-validation-error', 'valibot-validation-error', 'Notes'],
          rows: [
            [
              '`fromZodError(err, opts)`',
              '`fromValiError(err, opts)`',
              'Preserves `details` and `cause`',
            ],
            ['`fromZodIssue(issue, opts)`', '`fromValiIssue(issue, opts)`', 'Single Valibot issue'],
            ['`isZodErrorLike(err)`', '`isValiErrorLike(err)`', 'Cross-realm duck-typed guard'],
            ['`forceTitleCase`', '`capitalize`', 'ASCII-safe; preserves acronyms & i18n'],
            [
              '-',
              '`fromResult` / `unwrapResult` / `assertValid`',
              'First-class `v.safeParse` ergonomics',
            ],
            ['-', '`mergeValidationErrors`', 'Combine `params`, `query`, `body` cleanly'],
            [
              '-',
              '`createFormatter` / `createHttpFormatter` / `createCliFormatter`',
              'Shared defaults & cached builders',
            ],
            ['-', '`includeReceived: false` / `redactPaths`', 'Privacy-safe redaction by default'],
            [
              '-',
              '`toFlat` / `toFieldErrors` / `toFirstFieldError` / `toNestedErrors`',
              'Built-in form-ready outputs',
            ],
            [
              '-',
              '`getFieldError` / `getFieldErrors` / `hasFieldError`',
              'Safe single-field lookups',
            ],
            [
              '-',
              '`toProblemDetails` / `toProblemDetailsResponse`',
              'RFC 9457 JSON & Fetch Response',
            ],
          ],
        },
      },
    ],
  },
  {
    slug: 'api-reference',
    title: 'API reference',
    category: 'Look up',
    summary: 'Every function you can import, by entry point.',
    sections: [
      {
        id: 'core-exports',
        heading: 'valibot-validation-error',
        body: 'Primary entry point containing converters, `ValidationError`, `createFormatter`, structured outputs, field lookups, path formatting, and guards.',
        table: {
          headers: ['Export', 'Category', 'Signature Summary'],
          rows: [
            ['`fromValiError`', 'Converter', '`(error, options?) => ValidationError`'],
            ['`fromValiIssue`', 'Converter', '`(issue, options?) => ValidationError`'],
            ['`fromIssues`', 'Converter', '`(issues, options?) => ValidationError`'],
            ['`fromResult`', 'Converter', '`(result, options?) => ValidationError | null`'],
            ['`fromError`', 'Converter', '`(error: unknown, options?) => ValidationError`'],
            [
              '`toValidationError`',
              'Converter',
              '`(options?) => (error: unknown) => ValidationError`',
            ],
            [
              '`unwrapResult`',
              'Control flow',
              '`(result, options?) => TOutput` (throws `ValidationError`)',
            ],
            ['`assertValid`', 'Control flow', '`(result, options?) => asserts result is Success`'],
            [
              '`mergeValidationErrors`',
              'Control flow',
              '`(sources, options?) => ValidationError | null`',
            ],
            ['`createFormatter`', 'Factory', '`(defaults?) => ValidationErrorFormatter`'],
            ['`createMessageBuilder`', 'Builder', '`(options?) => MessageBuilder`'],
            ['`toArray`', 'Structured', '`(input: IssueSource, options?) => string[]`'],
            ['`toFlat`', 'Structured', '`(input: IssueSource, options?) => FlatValidationErrors`'],
            [
              '`toFieldErrors`',
              'Structured',
              '`(input: IssueSource, options?) => Record<string, string[]>`',
            ],
            [
              '`toFirstFieldError`',
              'Structured',
              '`(input: IssueSource, options?) => Record<string, string>`',
            ],
            [
              '`toNestedErrors`',
              'Structured',
              '`(input: IssueSource, options?) => NestedValidationErrors`',
            ],
            [
              '`getFieldError`',
              'Lookup',
              '`(input: IssueSource, path, options?) => string | undefined`',
            ],
            ['`getFieldErrors`', 'Lookup', '`(input: IssueSource, path, options?) => string[]`'],
            ['`hasFieldError`', 'Lookup', '`(input: IssueSource, path, options?) => boolean`'],
            [
              '`formatPath`',
              'Utility',
              "`(path, format?: 'dot' | 'bracket' | 'pointer') => string | undefined`",
            ],
            ['`isValidationError`', 'Guard', '`(error: unknown) => error is ValidationError`'],
            ['`isValidationErrorLike`', 'Guard', '`(error: unknown) => error is ValidationError`'],
            ['`isValiErrorLike`', 'Guard', '`(error: unknown) => error is ValiErrorLike`'],
          ],
        },
      },
      {
        id: 'subpath-exports',
        heading: 'Other imports',
        body: 'Opt-in subpaths keep your core bundle tiny while providing first-class ecosystem integrations.',
        table: {
          headers: ['Subpath', 'Exports'],
          rows: [
            ['`./standard-schema`', '`fromStandardIssues`, `fromStandardResult`, `parseStandard`'],
            [
              '`./http`',
              '`PROBLEM_JSON_CONTENT_TYPE`, `toProblemDetails`, `toProblemDetailsResponse`, `createHttpFormatter`',
            ],
            ['`./cli`', '`formatCliError`, `createCliFormatter`, `stripAnsi`'],
            [
              '`./i18n`',
              '`en`, `de`, `es`, `fr`, `pt`, `ja`, `zh`, `fa`, `ar`, `it`, `ko`, `nl`, `pl`, `ru`, `tr`, `uk`, `localePresets`, `getLocalePreset`, `createLocalizedMessageBuilder`',
            ],
          ],
        },
      },
    ],
  },
  {
    slug: 'changelog',
    title: 'Changelog',
    category: 'Look up',
    summary: 'What changed in each release.',
    // Filled from CHANGELOG.md at build time.
    sections: [],
  },
];
