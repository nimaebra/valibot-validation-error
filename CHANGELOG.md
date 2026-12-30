# Changelog

All notable changes to `valibot-validation-error` are documented in this file.

## 1.3.0

Fixes wrong paths and two privacy leaks, adds nested lookups and `parseStandard`, and redesigns the website. Every import, option and default from 1.2.0 still works, Node `>=20` and Valibot `^1.0.0` are still supported, and there are still no runtime dependencies.

### Output changes from bug fixes

Check these if your code or tests compare exact messages or field names.

- **Unions inside objects and arrays keep their full path.**
  - `{ x: union }` reported some errors under `_root`. They are now under `x`.
  - A union of objects inside an array could report `a`. It is now `items[0].a`.
  - A nested union of objects could give one vague message, such as `Expected Object but received Object`. It now names the fields inside.
  - Unions at the top of a schema keep their field paths. Only `mergeValidationErrors` output changes for them, because the merged key is now included.
- **A field with the same name as `rootKey`** no longer replaces the root errors. Both are listed, root errors first.
- **Terminal output** escapes control characters that come from input keys and received values. Messages you write and paths from your own `formatPath` are unchanged.

### Security and privacy

- `redactPaths` now hides values inside nested unions. Before, a path such as `auth.password` did not match there, so the value was printed when `includeReceived` was on.
- `redactPaths` with a `/g` or `/y` regular expression no longer skips every second match.
- Terminal escape codes in user-controlled keys or values can no longer reach your terminal through `./cli`.
- Documented what redaction does not cover: custom messages, translated messages, field names and `error.details`.

### Features

- `includeNested` option for `getFieldError`, `getFieldErrors` and `hasFieldError`, also on `createFormatter`. With it, `address` also matches `address.zip` and `address[0]`.
- `parseStandard(schema, input, options?)` in `./standard-schema`. It validates with any Standard Schema library, sync or async, and returns typed output or throws a `ValidationError`.
- New exported types: `FieldLookupOptions`, `StandardSchemaLike` and `InferStandardOutput`.

### Fixes

- Passing `messageBuilder: undefined` uses the default instead of throwing.
- Valibot results are accepted in projects that turn on `exactOptionalPropertyTypes`.

### Website

- Clearer pages in light and dark, with self-hosted fonts and no sideways scrolling on phones.
- The demo on the home page uses the values you type.
- Every page is a real HTML file that answers with status 200, with its own title, description and preview image. Before, all pages except the home page answered 404.
- The playground works on phones, has resizable panels on desktop, and includes an example with a nested union.
- Fixed copying a playground link, which could hang in current versions of Chrome.
- Search ranks its results and no longer stops at 14.
- Docs, sizes, the changelog page and `llms.txt` are generated from one source.

### Tooling

- Upgraded to TypeScript 7, pnpm 12 and current GitHub Actions, and added Node 26 to CI.
- CI now also checks the packed package with Valibot 1.0.0 and TypeScript 5.4, audits dependencies, and tests the website in a browser, including accessibility.
- Added golden output, property-based and regression tests.

## 1.2.0

Additive feature, privacy, security, DX, website, and documentation release. Bumps minimum runtime engine to **Node `>=20.0.0`** (Node 18 is EOL) while keeping `valibot` `^1.0.0` as an optional peer dependency and zero runtime dependencies.

### Features

- **Control-Flow & Multi-Source Merging (`.`):**
  - Added `unwrapResult(result, options?)` returning typed `output` or throwing a privacy-safe `ValidationError`.
  - Added `assertValid(result, options?)` TypeScript assertion guard narrowing `result` in-place or throwing `ValidationError`.
  - Added `mergeValidationErrors(sources, options?)` accepting arrays or keyed records (e.g. `{ params, query, body }`) across heterogeneous schemas with immutable leading object path prefixes.
- **Uniform `IssueSource` & Field Lookups (`.` / `./http` / `./cli`):**
  - Exported `IssueSource`, `ValidationErrorLikeInput`, and `MergeErrorSources`.
  - Structured helpers (`toArray`, `toFlat`, `toFieldErrors`, `toFirstFieldError`, `toNestedErrors`) and HTTP/CLI helpers now accept `ValidationError`, `ValiError`, `SafeParseResult`, or raw `issues[]` uniformly (successful `SafeParseResult` yields empty outputs).
  - Added prototype-pollution-safe `getFieldError(input, path, options?)`, `getFieldErrors(input, path, options?)`, and `hasFieldError(input, path, options?)`.
- **Formatter Factory Polish & Subpath Factories:**
  - Bound `unwrapResult`, `assertValid`, `mergeValidationErrors`, `getFieldError`, `getFieldErrors`, and `hasFieldError` onto `ValidationErrorFormatter` / `createFormatter`, plus default `rootKey` and `errorsKey` options.
  - Added `createHttpFormatter(defaultOptions?)` (`./http`) merging `extensions` and `headers`, and `createCliFormatter(defaultOptions?)` (`./cli`).
  - Added `HeadersInit`-compatible `ResponseHeadersInit` support in `toProblemDetailsResponse` (safe across non-DOM TypeScript lib configs) with case-insensitive `Content-Type` handling.
  - Added optional `locale?: CliLocalePreset` option to `./cli` without coupling `./cli` to `./i18n`.
- **16 Tree-Shakeable i18n Presets (`./i18n`):**
  - Added 8 new locales: `ar`, `it`, `ko`, `nl`, `pl`, `ru`, `tr`, and `uk` (16 total). Single-locale preset imports remain ~180 B gzipped.
- **Performance:**
  - Added a bounded 256-entry compiled regex cache and bracketed special-character key normalization (e.g. `meta["api-key"]` matches `**.api-key`) to `redactPaths`.
  - Split internal `flatFromIssues` / `fieldErrorsFromIssues` paths so `ValidationError` methods skip unnecessary input checks and keep minimal `fromValiError` at 3.2 KB gzipped.

### Security & Privacy

- **Fixed `./standard-schema` privacy leak:** `fromStandardResult` / `fromStandardIssues` now preserve native Valibot issue metadata when present so default `includeReceived: false` redaction and `redactPaths` apply identically to `fromResult`, and infer stripped Valibot-style `: Received ...` / `but received "..."` literals for non-Valibot stripped issues.
- **Resolved all 5 dev-dependency vulnerabilities (`pnpm audit`: 0 vulnerabilities):** Upgraded `vitest` to `^5.1.2` (fixing 2 critical `tinypool` RCE advisories and 3 moderate `vitest`/`@vitest/mocker` advisories).

### Package & Tooling Upgrades

- Upgraded `@biomejs/biome` to `^2.6.12` (migrated `biome.json` to v2), `@types/node` to `^24.0.0`, `@vitest/coverage-v8` to `^5.1.2`, `esbuild` to `^0.28.2`, `tsdown` to `^0.23.13`, `valibot` devDep to `^1.6.0`.
- Upgraded website to `vite` `^8.4.6`, `@vitejs/plugin-react` `^6.4.0`, `lucide-react` `^1.96.0` (with inline GitHub SVG icon), and replaced the redundant `cn` package with local `clsx` + `tailwind-merge`.
- Exported `./package.json` in `package.json`.

### Website, Docs & Playground

- Added route-level `React.lazy()` code-splitting and Rolldown `manualChunks`, dropping the initial app chunk from 1,004 KB to 138 KB (43.6 KB gzip) with zero `>500 KB` chunk warnings.
- Added semantic `<Link>` navigation, `favicon.svg`, Open Graph / Twitter Card tags, per-route `<title>` / `<meta description>`, `robots.txt`, `sitemap.xml`, `llms.txt`, and `llms-full.txt`.
- Added `<RichText />` inline formatting, mobile collapsible docs drawer, TOC `IntersectionObserver` scroll-spy, heading anchors, keyboard-navigable `SearchModal` with section deep-links, and 3 new docs pages (`vs-valibot-builtins`, `api-reference`, `changelog`).
- Upgraded Playground `CodeEditor` (line numbers, `Tab`/`Shift+Tab` indent, `⌘⇧F` JSON format), compressed `#z=` share URLs (`CompressionStream` with legacy `#s=` fallback), 16 locales, `Flat / JSON` tab, and live `Compare` tab (`v.summarize()` & `v.flatten()`).

### DX & CI

- Configured `@vitest/coverage-v8` thresholds (`lines: 95, functions: 95, statements: 95, branches: 90`).
- Added 4 new examples (`unwrap-and-assert.ts`, `merge-errors.ts`, `field-lookups.ts`, `subpath-formatters.ts`) and `test/examples.test.ts` smoke tests executed in CI.
- Added `@example` JSDoc blocks to public exports, unified scripts (`typecheck`, `test:coverage`, `check:web`, `check:all`), and updated CI Node matrix to `[20, 22, 24]`.

## 1.1.0

100% backward-compatible feature and DX release adding configured formatters, form-ready structured outputs, granular path redaction, RFC 9457 Response helpers, CLI grouping, prototype-pollution hardening, and the interactive documentation & playground website.

### Features

- **Configured Formatter Factory (`.`):**
  - Added `createFormatter(defaultOptions?)` and `ValidationErrorFormatter` so apps can configure `prefix`, locale presets, `pathFormat`, `redactPaths`, `unionStrategy`, and `fallbackMessage` once and reuse a cached `MessageBuilder` across every converter and structured helper.
- **Form-Ready Structured Outputs (`.`):**
  - Added standalone, tree-shakeable `toFirstFieldError(issues, options?)` returning `Record<string, string>` with only the first error per field.
  - Added standalone, tree-shakeable `toNestedErrors(issues, options?)` returning a schema-mirrored error tree (`NestedValidationErrors`) supporting simultaneous container and child errors under `errorsKey` (default `'_errors'`).
- **Selective Privacy Redaction (`.` / `./http` / `./cli`):**
  - Added `redactPaths` supporting exact paths (`'password'`), single-segment wildcards (`'auth.*'`, `'users[*].ssn'`), deep wildcards (`'**.apiKey'`), `RegExp`, and predicate functions `(path, issue) => boolean`. Matching paths stay redacted even when `includeReceived: true` is enabled.
  - Supported `redactPaths` on `ValidationError.prototype.toJSON(options?)` as well.
- **RFC 9457 HTTP Upgrades (`./http`):**
  - Exported `PROBLEM_JSON_CONTENT_TYPE = 'application/problem+json'`.
  - Added `toProblemDetailsResponse(input, options?)` returning a standard Fetch API `Response` with `Content-Type: application/problem+json; charset=utf-8` and custom `headers`.
  - Added `extensions?: Record<string, unknown>` to `toProblemDetails` (with reserved core key protection).
  - Deduplicated `errors[]` by `(pointer, message)` when `deduplicate` is enabled (default `true`).
- **CLI Upgrades (`./cli`):**
  - Added `groupByPath?: boolean` to group multiple issues sharing a path beneath one field heading.
  - `formatCliError` now accepts `SafeParseResultLike` directly (returning `''` on success).
- **Website & Playground (`/website`):**
  - Added a Vite + React + Tailwind v4 documentation site, filterable Examples gallery, and live sandboxed Web Worker Playground deployed via GitHub Pages.

### Security

- Hardened `toFlat`, `toFieldErrors`, `toFirstFieldError`, and `toNestedErrors` against prototype pollution (`__proto__`, `constructor`, `prototype`, `toString`, `hasOwnProperty`) using `Object.prototype.hasOwnProperty` checks and `Object.defineProperty`.
- Protected reserved RFC 9457 fields (`type`, `title`, `status`, `detail`, `instance`, `errors`) when merging `extensions`.

### Documentation & Community

- Added `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, GitHub issue/PR templates, Dependabot config, and new examples for Next.js Route Handlers, React forms, and `createFormatter`.
- Removed unused `.changeset/` config in favor of the existing GitHub Release trusted-publishing workflow.

## 1.0.0

Initial stable release of `valibot-validation-error` — zero runtime dependencies, tree-shakeable (`sideEffects: false`), dual ESM/CJS with `.d.ts`/`.d.cts`, and optional `valibot` v1 peer dependency.

### Features

- **Core API (`.`):**
  - `ValidationError` class (`name: 'ValibotValidationError'`) preserving `details` and standard `Error` `cause`, with `toString()`, privacy-safe `toJSON()`, `toArray()`, `toFlat()`, and `toFieldErrors()`.
  - Converters: `fromValiError`, `fromValiIssue`, `fromIssues`, `fromResult` (with narrowing overloads for `v.safeParse` / `v.safeParseAsync`), `fromError`, and `toValidationError`.
  - Cross-realm / multi-version safe type guards: `isValidationError`, `isValidationErrorLike`, and `isValiErrorLike`.
  - `createMessageBuilder` and `DEFAULT_MESSAGE_BUILDER_OPTIONS` with deterministic 6-stage formatting pipeline (sub-issue expansion, privacy redaction, ASCII-safe capitalization, path formatting, deduplication, truncation + overflow summary).
  - `formatPath` supporting `'dot'`, `'bracket'`, and `'pointer'` (RFC 6901) across all 5 Valibot `IssuePathItem` types (`object`, `array`, `map`, `set`, `unknown`), symbol keys, and `origin: 'key'` disambiguation.
  - Privacy-by-default `includeReceived: false` redacting literal user inputs while preserving count actions (`minLength`, `maxSize`, `bytes`, etc.) and custom/`@valibot/i18n` messages.
  - Intelligent `union`, `variant`, `intersect` (and async variant) expansion with cycle protection and depth limiting (`unionStrategy: 'smart' | 'parent' | 'flatten'`).
- **Standard Schema v1 (`./standard-schema`):**
  - `fromStandardIssues` and `fromStandardResult` (works with or without `valibot` installed).
- **RFC 9457 / RFC 7807 Problem Details (`./http`):**
  - `toProblemDetails` producing structured API error responses with RFC 6901 JSON Pointers.
- **CLI Pretty-Printer (`./cli`):**
  - Zero-dependency `formatCliError` and `stripAnsi` with automatic `NO_COLOR` / `FORCE_COLOR` / `isTTY` detection, optional metadata, bullets, and overflow summary.
- **Localized Connector Presets (`./i18n`):**
  - Tree-shakeable named presets for `en`, `de`, `es`, `fr`, `pt`, `ja`, `zh`, and `fa`, plus `localePresets`, `getLocalePreset`, and `createLocalizedMessageBuilder`.
