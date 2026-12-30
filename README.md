# valibot-validation-error

[![CI](https://github.com/nimaebra/valibot-validation-error/actions/workflows/ci.yml/badge.svg)](https://github.com/nimaebra/valibot-validation-error/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/valibot-validation-error.svg)](https://www.npmjs.com/package/valibot-validation-error)
[![npm downloads](https://img.shields.io/npm/dm/valibot-validation-error.svg)](https://www.npmjs.com/package/valibot-validation-error)
[![license](https://img.shields.io/npm/l/valibot-validation-error.svg)](./LICENSE)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](./tsconfig.json)

Convert **Valibot v1** validation errors and issues into clean, human-readable, privacy-safe error messages — with zero runtime dependencies and opt-in subpaths for Standard Schema, RFC 9457 Problem Details, CLI output, and i18n.

**[Documentation](https://nimaebra.github.io/valibot-validation-error/docs/getting-started)** · **[Interactive Playground](https://nimaebra.github.io/valibot-validation-error/playground)** · **[Examples](https://nimaebra.github.io/valibot-validation-error/examples)** · **[Changelog](./CHANGELOG.md)** · **[llms.txt](https://nimaebra.github.io/valibot-validation-error/llms.txt)**

---

## Before vs. After

```ts
import * as v from 'valibot';
import { fromResult, toFirstFieldError, toNestedErrors } from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';

const UserSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  password: v.pipe(v.string(), v.minLength(10), v.regex(/[!@#$]/, 'must include a symbol')),
  addresses: v.array(v.object({ zip: v.pipe(v.string(), v.minLength(5)) })),
});

const result = v.safeParse(UserSchema, {
  email: 'secret-bad-input',
  password: 'pw',
  addresses: [{ zip: '12' }],
});

if (!result.success) {
  const err = fromResult(result);

  err.toString();
  // Validation error: Invalid email at "email"; Invalid length: Expected >=10 but received 2 at "password"; Must include a symbol at "password"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"

  toFirstFieldError(result.issues);
  // { email: 'Invalid email', password: 'Invalid length: Expected >=10 but received 2', 'addresses[0].zip': 'Invalid length: Expected >=5 but received 2' }

  formatCliError(result, { groupByPath: true });
  // ✖ Validation failed (4 issues)
  //   • email: Invalid email
  //   • password
  //     - Invalid length: Expected >=10 but received 2
  //     - Must include a symbol
  //   • addresses[0].zip: Invalid length: Expected >=5 but received 2
}
```

---

## Installation

```bash
pnpm add valibot-validation-error
# or npm install / yarn add / bun add valibot-validation-error
```

`valibot` (`^1.0.0`) is an **optional peer dependency** (not required if you only use `valibot-validation-error/standard-schema`). Requires Node `>=20.0.0`.

---

## Bundle Sizes (Measured via esbuild + gzip)

| Import                                                       | Gzipped    | Notes                                                                                                            |
| ------------------------------------------------------------ | ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `fromValiError` (minimal core)                               | **3.4 KB** | Tree-shakes `createFormatter`, `unwrapResult`, `assertValid`, `mergeValidationErrors`, lookups, and all subpaths |
| Full core (`.`)                                              | **5.0 KB** | All converters, control-flow helpers, structured outputs, lookups, `createFormatter`                             |
| `./standard-schema`                                          | **3.8 KB** | Privacy-safe by default; zero Valibot dependency required                                                        |
| `./http`                                                     | **3.1 KB** | RFC 9457 Problem Details + `createHttpFormatter` + `toProblemDetailsResponse`                                    |
| `./cli`                                                      | **3.2 KB** | Zero-dependency ANSI pretty-printer + `groupByPath` + `locale` + `createCliFormatter`                            |
| `./i18n` (single locale, e.g. `de` + `createMessageBuilder`) | **2.6 KB** | Preset alone is **180 B** gzip; unused locales tree-shake completely                                             |
| `./i18n` (dynamic lookup, all 16 locales)                    | **3.6 KB** | `createLocalizedMessageBuilder` with all 16 built-in locales                                                     |

---

## New in 1.3.0

- **Look up a field and everything below it:** `hasFieldError(result, 'address', { includeNested: true })` also covers `address.zip` and `address[0]`. Works on `getFieldError` and `getFieldErrors` too.
- **Parse with any Standard Schema library:** `parseStandard(schema, input)` from `./standard-schema` returns typed output or throws a `ValidationError`.
- **Correct paths inside nested unions:** errors now report `x` instead of `_root`, and `redactPaths` matches there too. If your code compares exact messages or field names, read [what changed](./CHANGELOG.md#output-changes-from-bug-fixes).

---

## Key Features

- **Control-Flow & Multi-Source Merging:** `unwrapResult(result)` returns typed output or throws a privacy-safe `ValidationError`, `assertValid(result)` narrows in-place, and `mergeValidationErrors({ params, query, body })` combines heterogeneous results with immutable leading path prefixes.
- **Uniform `IssueSource` & Field Lookups:** All structured helpers (`toArray`, `toFlat`, `toFieldErrors`, `toFirstFieldError`, `toNestedErrors`) and HTTP/CLI helpers accept `ValidationError`, `ValiError`, `SafeParseResult`, or raw `issues[]`. Query single fields via `getFieldError`, `getFieldErrors`, and `hasFieldError`.
- **Configured Formatter Factories:** Configure defaults once via `createFormatter` (core, now with `rootKey`/`errorsKey` defaults), `createHttpFormatter` (`./http`, merging `extensions` & `headers`), and `createCliFormatter` (`./cli`).
- **Prototype-Pollution Hardened:** Structured helpers and field lookups safely handle untrusted keys like `__proto__`, `constructor`, `prototype`, and `toString` via `Object.prototype.hasOwnProperty` and `Object.defineProperty`.
- **Privacy by Default + Cached `redactPaths`:** Raw literal inputs are stripped automatically (`includeReceived: false`) across every API **including `./standard-schema`**. Wildcard `redactPaths` (`'password'`, `'auth.*'`, `'users[*].ssn'`, `'**.apiKey'`, `RegExp`, or predicate) cache compiled regexes and match bracketed special-character keys like `meta["api-key"]`.
- **RFC 9457 HTTP Responses (`./http`):** `toProblemDetails` (with `extensions` + reserved-key protection + `errors[]` deduplication) and `toProblemDetailsResponse` returning a Fetch API `Response` with `application/problem+json; charset=utf-8` and `HeadersInit`-compatible `headers`.
- **CLI Pretty-Printer (`./cli`):** `formatCliError` accepts any `IssueSource` (returns `''` on success), respects `NO_COLOR`/`FORCE_COLOR`/`isTTY`, and supports `groupByPath`, `[kind/type]` metadata, and `locale` presets.
- **16 Tree-Shakeable i18n Presets (`./i18n`):** `en`, `de`, `es`, `fr`, `pt`, `ja`, `zh`, `fa`, `ar`, `it`, `ko`, `nl`, `pl`, `ru`, `tr`, and `uk`.
- **Cross-Realm Safe:** Duck-typed `isValiErrorLike` and `isValidationErrorLike`.

---

## Quick Examples

### Configured Formatter + Selective Redaction

```ts
import { createFormatter } from 'valibot-validation-error';
import { de } from 'valibot-validation-error/i18n';

const fmt = createFormatter({
  ...de,
  prefix: 'API-Fehler',
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.apiKey'],
});

const err = fmt.fromResult(result);
```

### RFC 9457 Fetch Response (Next.js, Hono, Workers, Bun, Deno)

```ts
import { toProblemDetailsResponse } from 'valibot-validation-error/http';

return toProblemDetailsResponse(result.issues, {
  status: 422,
  instance: '/api/orders',
  extensions: { requestId: 'req_123' },
});
```

### More Examples

- [`examples/basic-parse.ts`](./examples/basic-parse.ts)
- [`examples/safe-parse.ts`](./examples/safe-parse.ts)
- [`examples/unwrap-and-assert.ts`](./examples/unwrap-and-assert.ts)
- [`examples/merge-errors.ts`](./examples/merge-errors.ts)
- [`examples/field-lookups.ts`](./examples/field-lookups.ts)
- [`examples/nested-lookups.ts`](./examples/nested-lookups.ts)
- [`examples/parse-standard.ts`](./examples/parse-standard.ts)
- [`examples/configured-formatter.ts`](./examples/configured-formatter.ts)
- [`examples/subpath-formatters.ts`](./examples/subpath-formatters.ts)
- [`examples/form-errors.ts`](./examples/form-errors.ts)
- [`examples/nextjs-route-handler.ts`](./examples/nextjs-route-handler.ts)
- [`examples/hono-middleware.ts`](./examples/hono-middleware.ts)
- [`examples/express-middleware.ts`](./examples/express-middleware.ts)
- [`examples/cli-output.ts`](./examples/cli-output.ts)
- [`examples/i18n-presets.ts`](./examples/i18n-presets.ts)

Full API reference, path formatting guide, and `zod-validation-error` migration table live in the **[documentation site](https://nimaebra.github.io/valibot-validation-error/docs/getting-started)**.

---

## Contributing & Security

- [Contributing Guide](./CONTRIBUTING.md)
- [Security Policy](./SECURITY.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)

## License

[MIT](./LICENSE)
