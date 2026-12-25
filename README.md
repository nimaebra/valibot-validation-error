# valibot-validation-error

[![CI](https://github.com/nimaebra/valibot-validation-error/actions/workflows/ci.yml/badge.svg)](https://github.com/nimaebra/valibot-validation-error/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/valibot-validation-error.svg)](https://www.npmjs.com/package/valibot-validation-error)
[![npm downloads](https://img.shields.io/npm/dm/valibot-validation-error.svg)](https://www.npmjs.com/package/valibot-validation-error)
[![license](https://img.shields.io/npm/l/valibot-validation-error.svg)](./LICENSE)
[![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](./tsconfig.json)

Convert **Valibot v1** validation errors and issues into clean, human-readable, privacy-safe error messages — with zero runtime dependencies and opt-in subpaths for Standard Schema, RFC 9457 Problem Details, CLI output, and i18n.

**[Documentation](https://nimaebra.github.io/valibot-validation-error/docs/getting-started)** · **[Interactive Playground](https://nimaebra.github.io/valibot-validation-error/playground)** · **[Examples](https://nimaebra.github.io/valibot-validation-error/examples)** · **[Changelog](./CHANGELOG.md)**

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

`valibot` (`^1.0.0`) is an **optional peer dependency** (not required if you only use `valibot-validation-error/standard-schema`).

---

## Bundle Sizes (Measured via esbuild + gzip)

| Import | Gzipped | Notes |
| --- | --- | --- |
| `fromValiError` (minimal core) | **3.1 KB** | Tree-shakes `createFormatter`, `toNestedErrors`, `toFirstFieldError`, and all subpaths |
| Full core (`.`) | **4.3 KB** | All converters, structured outputs, `createFormatter` |
| `./standard-schema` | **3.3 KB** | Zero Valibot dependency required |
| `./http` | **2.8 KB** | RFC 9457 Problem Details + `toProblemDetailsResponse` |
| `./cli` | **2.8 KB** | Zero-dependency ANSI pretty-printer + `groupByPath` |
| `./i18n` (single locale, e.g. `de`) | **2.9 KB** | Unused locales tree-shake completely |

---

## Key Features (v1.1.0)

- **Configured Formatter Factory:** Configure `prefix`, locale preset, `pathFormat`, `redactPaths`, and `unionStrategy` once via `createFormatter(defaults)` and reuse across all converters and structured helpers with a cached `MessageBuilder`.
- **Form-Ready Structured Outputs:** `toArray`, `toFlat`, `toFieldErrors`, `toFirstFieldError` (single message per field), `toNestedErrors` (schema-mirrored tree supporting simultaneous container + child errors under `_errors`), and BigInt/circular-safe `toJSON()`.
- **Prototype-Pollution Hardened:** Structured helpers safely handle untrusted keys like `__proto__`, `constructor`, `prototype`, and `toString` via `Object.prototype.hasOwnProperty` and `Object.defineProperty`.
- **Privacy by Default + `redactPaths`:** Raw literal inputs are stripped automatically (`includeReceived: false`). When debugging with `includeReceived: true`, `redactPaths` (`'password'`, `'auth.*'`, `'users[*].ssn'`, `'**.apiKey'`, `RegExp`, or predicate) keeps sensitive values redacted everywhere.
- **RFC 9457 HTTP Responses (`./http`):** `toProblemDetails` (with `extensions` + reserved-key protection + `errors[]` deduplication) and `toProblemDetailsResponse` returning a Fetch API `Response` with `application/problem+json; charset=utf-8`.
- **CLI Pretty-Printer (`./cli`):** `formatCliError` accepts `SafeParseResult` directly (returns `''` on success), respects `NO_COLOR`/`FORCE_COLOR`/`isTTY`, and supports `groupByPath` and `[kind/type]` metadata.
- **i18n Connector Presets (`./i18n`):** Tree-shakeable presets for `en`, `de`, `es`, `fr`, `pt`, `ja`, `zh`, and `fa`.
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
- [`examples/configured-formatter.ts`](./examples/configured-formatter.ts)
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
