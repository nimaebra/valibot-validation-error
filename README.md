# valibot-validation-error

Convert **Valibot v1** validation errors and issues into clean, human-readable, developer- and user-friendly error messages.

Zero runtime dependencies · Tree-shakeable (`sideEffects: false`) · Optional `valibot` peer dependency · Standard Schema v1 · RFC 9457 / RFC 7807 Problem Details

## Before / After

```ts
import * as v from 'valibot';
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
  const err = fromResult(result);
  console.error(err.toString());
  // Validation error: Invalid email at "email"; Invalid length: Expected >=5 but received 2 at "addresses[0].zip"
}
```

## Why `valibot-validation-error`?

- **Valibot v1 native**: First-class `fromResult` for `v.safeParse` / `v.safeParseAsync`, smart handling of all 5 `IssuePathItem` types (`object`, `array`, `map`, `set`, `unknown`), and intelligent `union` / `variant` / `intersect` formatting.
- **Privacy by default**: Raw literal input values (passwords, emails, tokens) are redacted from formatted messages and `toJSON()` unless you explicitly set `includeReceived: true`. Safe count actions (`minLength`, `maxSize`, `bytes`) keep their numeric counts.
- **Tiny & modular**: Zero runtime dependencies, dual ESM + CJS, `.d.ts` + `.d.cts`, and `sideEffects: false`.
- **Cross-realm safe**: Duck-typed `isValiErrorLike` and `isValidationErrorLike` work across realms and duplicate package versions.
- **Opt-in subpaths**: `./standard-schema` (works even without `valibot` installed), `./http` (RFC 9457 / RFC 7807 Problem Details with RFC 6901 JSON Pointers), `./cli` (ANSI-colored terminal pretty-printer), and `./i18n` (tree-shakeable localized connector/overflow presets complementing `@valibot/i18n`).

## Installation

```bash
pnpm add valibot-validation-error
# or
npm install valibot-validation-error
# or
bun add valibot-validation-error
```

## Quick Start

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
    console.error(validationError.details); // original Valibot issues
  }
}
```

### With `v.safeParse`

```ts
import * as v from 'valibot';
import { fromResult } from 'valibot-validation-error';

const result = v.safeParse(UserSchema, payload);
if (!result.success) {
  const error = fromResult(result, { prefix: 'Invalid payload' });
  console.log(error.toFieldErrors());
  // { email: ['Invalid email'], 'addresses[0].zip': ['Invalid length: Expected >=5 but received 2'] }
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

## API Reference

### Converters & Builders

| Export | Description |
| --- | --- |
| `ValidationError` | Custom `Error` (`name: 'ValibotValidationError'`) with `details`, `cause`, `toString()`, `toJSON()`, `toArray()`, `toFlat()`, `toFieldErrors()`. |
| `fromValiError(error, options?)` | Converts a `ValiError` instance while preserving `details` and `cause`. |
| `fromValiIssue(issue, options?)` | Converts a single Valibot issue into a `ValidationError`. |
| `fromIssues(issues, options?)` | Converts a `BaseIssue[]` array into a `ValidationError`. |
| `fromResult(result, options?)` | Converts a `SafeParseResult` into a `ValidationError` on failure, or `null` on success. |
| `fromError(error, options?)` | Safely converts any `unknown` caught value (`ValidationError`, `ValidationErrorLike`, `ValiErrorLike`, `Error`, primitive). |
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

### Subpath: `valibot-validation-error/standard-schema`

```ts
import { fromStandardIssues, fromStandardResult } from 'valibot-validation-error/standard-schema';

const result = await schema['~standard'].validate(input);
const error = fromStandardResult(result);
```

### Subpath: `valibot-validation-error/http` (RFC 9457 / RFC 7807)

```ts
import { isValiErrorLike, isValidationErrorLike } from 'valibot-validation-error';
import { toProblemDetails } from 'valibot-validation-error/http';

if (isValiErrorLike(err) || isValidationErrorLike(err)) {
  const problem = toProblemDetails(err, { status: 422, instance: req.url });
  // Content-Type: application/problem+json
}
```

### Subpath: `valibot-validation-error/cli`

Zero-dependency terminal pretty-printer with automatic `NO_COLOR`, `FORCE_COLOR`, and `process.stdout.isTTY` detection:

```ts
import { formatCliError } from 'valibot-validation-error/cli';

console.error(formatCliError(result.issues));
// ✖ Validation failed (2 issues)
//   • email: Invalid email
//   • addresses[0].zip: Invalid length: Expected >=5 but received 2
```

### Subpath: `valibot-validation-error/i18n`

Tree-shakeable connector and overflow presets (`en`, `de`, `es`, `fr`, `pt`, `ja`, `zh`, `fa`) complementing `@valibot/i18n`:

```ts
import { createLocalizedMessageBuilder, de } from 'valibot-validation-error/i18n';
import { fromResult } from 'valibot-validation-error';

const builder = createLocalizedMessageBuilder('de-DE');
const err = fromResult(result, { messageBuilder: builder });

// Or import a single locale preset for minimal bundle size:
const deBuilder = createLocalizedMessageBuilder(de);
```

## Recipes

- **Hono**: see [`examples/hono-middleware.ts`](./examples/hono-middleware.ts)
- **Express**: see [`examples/express-middleware.ts`](./examples/express-middleware.ts)
- **CLI**: see [`examples/cli-output.ts`](./examples/cli-output.ts)
- **i18n**: see [`examples/i18n-presets.ts`](./examples/i18n-presets.ts)
- **Fastify**: return `reply.code(problem.status).type('application/problem+json').send(toProblemDetails(err, { status: 400, instance: req.url }))` inside `setErrorHandler`.
- **Next.js Route Handlers**: return `Response.json(toProblemDetails(err, { status: 400, instance: req.url }), { status: 400, headers: { 'Content-Type': 'application/problem+json' } })`.
- **React forms**: use `err.toFieldErrors()` for direct field-name → error-list mapping.
- **`@valibot/i18n`**: pass `capitalize: false` if your locale manages casing; custom and non-ASCII messages are preserved verbatim.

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

## License

MIT
