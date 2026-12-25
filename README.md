# valibot-validation-error

[![CI](https://github.com/nimaebra/valibot-validation-error/actions/workflows/ci.yml/badge.svg)](https://github.com/nimaebra/valibot-validation-error/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/valibot-validation-error.svg)](https://www.npmjs.com/package/valibot-validation-error)
[![npm downloads](https://img.shields.io/npm/dm/valibot-validation-error.svg)](https://www.npmjs.com/package/valibot-validation-error)
[![bundle size](https://img.shields.io/bundlephobia/minzip/valibot-validation-error)](https://bundlephobia.com/package/valibot-validation-error)
[![license](https://img.shields.io/npm/l/valibot-validation-error.svg)](./LICENSE)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](./tsconfig.json)

Convert **Valibot v1** validation errors and issues into clean, human-readable, privacy-safe error messages — with zero runtime dependencies and opt-in subpaths for Standard Schema, RFC 9457 Problem Details, CLI output, and i18n.

---

## Table of Contents

- [Before vs. After](#before-vs-after)
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [Structured Outputs](#structured-outputs)
- [Privacy & Security by Default](#privacy--security-by-default)
- [Optional Subpaths](#optional-subpaths)
- [API Reference](#api-reference)
- [Framework Recipes](#framework-recipes)
- [Migrating from `zod-validation-error`](#migrating-from-zod-validation-error)
- [License](#license)

---

## Before vs. After

Given this schema and invalid payload:

```ts
import * as v from 'valibot';

const UserSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  addresses: v.array(v.object({ zip: v.pipe(v.string(), v.minLength(5)) })),
});

const payload = {
  email: 'secret-bad-input',
  addresses: [{ zip: '12' }],
};
```

### Before (raw Valibot)

`v.parse` only shows the first issue with no field path and leaks the raw input value; `v.safeParse` gives you a verbose array of low-level metadata objects:

```ts
try {
  v.parse(UserSchema, payload);
} catch (err) {
  console.error(err.message);
  // ❌ Invalid email: Received "secret-bad-input"
  //    (no path, hides the second error, leaks raw input)

  console.error(err.issues);
  // [
  //   { kind: 'validation', type: 'email', input: 'secret-bad-input', expected: null, received: '"secret-bad-input"', message: '...', path: [...] },
  //   { kind: 'validation', type: 'min_length', input: '12', expected: '>=5', received: '2', message: '...', path: [...] }
  // ]
}
```

### After (with `valibot-validation-error`)

Every issue is formatted cleanly with its exact path, duplicate/union noise collapsed, and sensitive raw input values redacted by default:

```ts
import { fromResult } from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';

const result = v.safeParse(UserSchema, payload);

if (!result.success) {
  const err = fromResult(result);

  console.error(err.toString());
  // ✅ Validation error: Invalid email at "email"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"

  console.log(err.toFieldErrors());
  // ✅ {
  //      email: ['Invalid email'],
  //      'addresses[0].zip': ['Invalid length: Expected >=5 but received 2'],
  //    }

  console.error(formatCliError(err));
  // ✅ ✖ Validation failed (2 issues)
  //      • email: Invalid email
  //      • addresses[0].zip: Invalid length: Expected >=5 but received 2
}
```

---

## Features

- **Valibot v1 native** — First-class `fromResult` for `v.safeParse` / `v.safeParseAsync`, support for all 5 `IssuePathItem` types (`object`, `array`, `map`, `set`, `unknown`), and intelligent `union` / `variant` / `intersect` formatting.
- **Privacy by default** — Literal input values (passwords, tokens, emails, numbers) are redacted from formatted messages and `toJSON()` unless you explicitly set `includeReceived: true`. Safe counts (`minLength`, `maxSize`, `bytes`) are preserved.
- **Zero runtime dependencies** — Tiny, tree-shakeable (`sideEffects: false`), dual ESM + CJS with `.d.ts` + `.d.cts`, and optional `valibot` peer dependency.
- **Cross-realm safe** — Duck-typed `isValiErrorLike` and `isValidationErrorLike` work across VM realms and multiple installed package versions.
- **Structured outputs** — `toFieldErrors()`, `toFlat()`, `toArray()`, and privacy-safe `toJSON()` (safe even when original `issue.input` contains `BigInt` or circular references).
- **Opt-in subpaths** — `./standard-schema`, `./http` (RFC 9457 Problem Details), `./cli` (ANSI pretty-printer), and `./i18n` (localized connector/overflow presets).

---

## Installation

```bash
pnpm add valibot-validation-error
# or
npm install valibot-validation-error
# or
yarn add valibot-validation-error
# or
bun add valibot-validation-error
```

`valibot` (`^1.0.0`) is an **optional peer dependency** — install it if you use Valibot schemas (not required if you only use `valibot-validation-error/standard-schema`).

---

## Quick Start

### With `v.safeParse`

```ts
import * as v from 'valibot';
import { fromResult } from 'valibot-validation-error';

const result = v.safeParse(UserSchema, payload);
if (!result.success) {
  const err = fromResult(result, { prefix: 'Invalid payload' });
  console.error(err.toString());
  // Invalid payload: Invalid email at "email"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"
}
```

### With `v.parse` (`try/catch`)

```ts
import * as v from 'valibot';
import { fromError, isValidationError } from 'valibot-validation-error';

try {
  v.parse(UserSchema, payload);
} catch (err) {
  const validationError = fromError(err);
  if (isValidationError(validationError)) {
    console.error(validationError.toString());
    console.error(validationError.details); // original Valibot issues array
    console.error(validationError.cause);   // original thrown ValiError
  }
}
```

### With `v.parseAsync` and `toValidationError`

```ts
import * as v from 'valibot';
import { toValidationError } from 'valibot-validation-error';

const data = await v.parseAsync(AsyncSchema, payload).catch((err) => {
  throw toValidationError({ prefix: 'Request rejected' })(err);
});
```

---

## Structured Outputs

Every `ValidationError` provides helper methods (also available as standalone tree-shakeable functions):

```ts
const err = fromResult(result);

// 1. Form-friendly flat map (root errors grouped under `_root` by default)
err.toFieldErrors();
// { email: ['Invalid email'], 'addresses[0].zip': ['Invalid length: Expected >=5 but received 2'] }

// 2. Separate root and nested errors
err.toFlat();
// { root: [], nested: { email: ['Invalid email'], 'addresses[0].zip': ['Invalid length: Expected >=5 but received 2'] } }

// 3. Formatted per-issue strings (without prefix)
err.toArray();
// ['Invalid email at "email"', 'Invalid length: Expected >=5 but received 2 at "addresses[0].zip"']

// 4. Privacy-safe JSON serialization (excludes raw `input` and non-serializable `requirement`)
JSON.stringify(err);
// {"name":"ValibotValidationError","message":"Validation error: ...","details":[{"path":"email","message":"Invalid email","kind":"validation","type":"email","expected":null}]}
```

---

## Privacy & Security by Default

Valibot's default messages often embed raw user input (e.g., `Invalid email: Received "my-secret"`). By default (`includeReceived: false`), this library strips or replaces literal received values so secrets and PII don't leak into logs or API responses:

| Case | Raw Valibot message | Default (`includeReceived: false`) | Opt-in (`includeReceived: true`) |
| --- | --- | --- | --- |
| Format validation (`email`) | `Invalid email: Received "secret"` | `Invalid email` | `Invalid email: Received "secret"` |
| Type mismatch (`number`) | `Invalid type: Expected number but received "secret"` | `Invalid type: Expected number but received string` | `Invalid type: Expected number but received "secret"` |
| Range check (`minValue`) | `Invalid value: Expected >=18 but received 13` | `Invalid value: Expected >=18 but received number` | `Invalid value: Expected >=18 but received 13` |
| Count action (`minLength`) | `Invalid length: Expected >=8 but received 3` | `Invalid length: Expected >=8 but received 3` | `Invalid length: Expected >=8 but received 3` |
| Custom / `@valibot/i18n` | `Your custom message` | `Your custom message` | `Your custom message` |

---

## Optional Subpaths

All subpaths are opt-in and completely excluded when you only import from `valibot-validation-error`.

### `valibot-validation-error/standard-schema`

Convert [Standard Schema v1](https://github.com/standard-schema/standard-schema) issues and results without requiring `valibot` to be installed:

```ts
import { fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const err = fromStandardResult(result);
// null on success, ValidationError on failure
```

### `valibot-validation-error/http` (RFC 9457 / RFC 7807)

Serialize validation failures into RFC 9457 Problem Details JSON with RFC 6901 JSON Pointers:

```ts
import { isValiErrorLike, isValidationErrorLike } from 'valibot-validation-error';
import { toProblemDetails } from 'valibot-validation-error/http';

if (isValiErrorLike(err) || isValidationErrorLike(err)) {
  const problem = toProblemDetails(err, { status: 422, instance: '/orders' });
  // {
  //   type: 'about:blank',
  //   title: 'Validation Failed',
  //   status: 422,
  //   detail: 'Invalid email at /email',
  //   instance: '/orders',
  //   errors: [{ pointer: '/email', message: 'Invalid email', kind: 'validation', type: 'email' }]
  // }
}
```

### `valibot-validation-error/cli`

Zero-dependency terminal pretty-printer with automatic `NO_COLOR`, `FORCE_COLOR`, and `process.stdout.isTTY` detection:

```ts
import { formatCliError } from 'valibot-validation-error/cli';

console.error(formatCliError(result.issues, { showMetadata: true }));
// ✖ Validation failed (2 issues)
//   • email: Invalid email [validation/email]
//   • addresses[0].zip: Invalid length: Expected >=5 but received 2 [validation/min_length]
```

### `valibot-validation-error/i18n`

Tree-shakeable connector and overflow presets (`en`, `de`, `es`, `fr`, `pt`, `ja`, `zh`, `fa`) complementing `@valibot/i18n`:

```ts
import { fromResult } from 'valibot-validation-error';
import { createLocalizedMessageBuilder, de } from 'valibot-validation-error/i18n';

// Resolve from any BCP-47 tag (falls back to `en` if unknown)
const builder = createLocalizedMessageBuilder('de-DE');
const err = fromResult(result, { messageBuilder: builder });

// Or import a single locale preset for minimal bundle size
const deOnly = createLocalizedMessageBuilder(de);
```

---

## API Reference

### Converters & Builders

| Export | Description |
| --- | --- |
| `ValidationError` | Custom `Error` (`name: 'ValibotValidationError'`) with `details`, `cause`, `toString()`, `toJSON()`, `toArray()`, `toFlat()`, `toFieldErrors()`. |
| `fromValiError(error, options?)` | Converts a `ValiError` instance while preserving `details` and `cause`. |
| `fromValiIssue(issue, options?)` | Converts a single Valibot issue into a `ValidationError`. |
| `fromIssues(issues, options?)` | Converts a `BaseIssue[]` array into a `ValidationError`. |
| `fromResult(result, options?)` | Converts a `SafeParseResult` into a `ValidationError` on failure, or `null` on success. |
| `fromError(error, options?)` | Safely converts any `unknown` caught value (`ValidationError`, `ValidationErrorLike`, `ValiErrorLike`, `Error`, or primitive). |
| `toValidationError(options?)` | Returns `(error: unknown) => ValidationError` for `.catch(...)` pipelines. |
| `createMessageBuilder(options?)` | Returns a reusable `(issues) => string` formatter. |
| `formatPath(path, format?)` | Formats a Valibot `path` array in `'dot'`, `'bracket'`, or `'pointer'` (RFC 6901) notation. |
| `toArray(issues, options?)` | Returns formatted per-issue strings without prefix. |
| `toFlat(issues, options?)` | Returns `{ root: string[], nested: Record<string, string[]> }`. |
| `toFieldErrors(issues, options?)` | Returns `Record<string, string[]>` (root errors under `rootKey ?? '_root'`). |

### Type Guards

| Export | Description |
| --- | --- |
| `isValidationError(error)` | `instanceof ValidationError` check. |
| `isValidationErrorLike(error)` | Cross-realm / multi-version duck-typed guard for `ValidationError`. |
| `isValiErrorLike(error)` | Cross-realm / multi-version duck-typed guard for Valibot `ValiError`. |

### `MessageBuilderOptions`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `prefix` | `string \| null` | `'Validation error'` | Text prepended to the message. Pass `null` or `''` to omit. |
| `prefixSeparator` | `string` | `': '` | Separator between `prefix` and body. |
| `issueSeparator` | `string` | `'; '` | Separator between formatted issues. |
| `unionSeparator` | `string` | `' or '` | Separator between collapsed union branches. |
| `maxIssuesInMessage` | `number` | `99` | Maximum issues included in `message`. |
| `showOverflowCount` | `boolean \| ((n: number) => string)` | `true` | Appends `...and N more issue(s)` when truncated. |
| `includePath` | `boolean` | `true` | Whether to append formatted paths. |
| `pathFormat` | `'dot' \| 'bracket' \| 'pointer'` | `'dot'` | Path notation style. |
| `pathSeparator` | `string` | `' at '` | Separator between message and path. |
| `formatPath` | `(path, issue) => string \| undefined` | — | Custom path formatter overriding `pathFormat`. |
| `capitalize` | `boolean` | `true` | Uppercases leading ASCII lowercase letters (preserves acronyms & i18n text). |
| `deduplicate` | `boolean` | `true` | Collapses duplicate formatted messages. |
| `includeReceived` | `boolean` | `false` | Opt in to showing raw received literal input values. |
| `unionStrategy` | `'smart' \| 'parent' \| 'flatten'` | `'smart'` | How nested `issue.issues` are expanded. |
| `maxUnionDepth` | `number` | `5` | Max recursion depth for nested sub-issues. |
| `formatIssue` | `(issue, ctx) => string` | — | Full per-issue formatting override. |

### Path Formats

| `pathFormat` | Example (`meta`, `'content-type'`, `0`, `'a/b~c'`) |
| --- | --- |
| `'dot'` (default) | `meta["content-type"][0]["a/b~c"]` |
| `'bracket'` | `["meta"]["content-type"][0]["a/b~c"]` |
| `'pointer'` (RFC 6901) | `/meta/content-type/0/a~1b~0c` |

---

## Framework Recipes

- **Hono**: [`examples/hono-middleware.ts`](./examples/hono-middleware.ts)
- **Express**: [`examples/express-middleware.ts`](./examples/express-middleware.ts)
- **CLI**: [`examples/cli-output.ts`](./examples/cli-output.ts)
- **i18n**: [`examples/i18n-presets.ts`](./examples/i18n-presets.ts)
- **Basic `v.parse`**: [`examples/basic-parse.ts`](./examples/basic-parse.ts)
- **Basic `v.safeParse`**: [`examples/safe-parse.ts`](./examples/safe-parse.ts)
- **Fastify**: Return `reply.code(problem.status).type('application/problem+json').send(toProblemDetails(err, { status: 400, instance: req.url }))` inside `setErrorHandler`.
- **Next.js Route Handlers**: Return `Response.json(toProblemDetails(err, { status: 400, instance: req.url }), { status: 400, headers: { 'Content-Type': 'application/problem+json' } })`.
- **React forms**: Pass `err.toFieldErrors()` directly to form state.

---

## Migrating from `zod-validation-error`

| `zod-validation-error` | `valibot-validation-error` | Notes |
| --- | --- | --- |
| `fromZodError(err, opts)` | `fromValiError(err, opts)` | Preserves `details` and `cause`. |
| `fromZodIssue(issue, opts)` | `fromValiIssue(issue, opts)` | Single Valibot issue. |
| `isZodErrorLike(err)` | `isValiErrorLike(err)` | Cross-realm safe. |
| `forceTitleCase` | `capitalize` | ASCII-safe, preserves acronyms & i18n. |
| — | `fromResult(result, opts)` | First-class `v.safeParse` support. |
| — | `fromIssues(issues, opts)` | Direct `BaseIssue[]` conversion. |
| — | `includeReceived: false` | Privacy-safe redaction enabled by default. |
| — | `showOverflowCount: true` | Appends `...and N more issues` on truncation. |
| — | `toFlat()` / `toFieldErrors()` / `toJSON()` | Built-in structured outputs. |

---

## License

[MIT](./LICENSE)
