# Changelog

All notable changes to `valibot-validation-error` are documented in this file.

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
