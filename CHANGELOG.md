# Changelog

All notable changes to `valibot-validation-error` are documented in this file.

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
