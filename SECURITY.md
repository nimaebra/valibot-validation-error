# Security Policy

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `1.x`   | Yes       |

## Security Model

`valibot-validation-error` is designed to be privacy-safe by default:

- Raw literal received values are stripped or replaced with safe type names when `includeReceived` is `false` (the default).
- When `includeReceived: true` is opted into for debugging, `redactPaths` keeps sensitive paths redacted across strings, `toJSON()`, structured helpers, RFC 9457 Problem Details, and CLI output.
- Structured helpers (`toFlat`, `toFieldErrors`, `toFirstFieldError`, `toNestedErrors`) guard dynamic keys against prototype pollution (`__proto__`, `constructor`, `prototype`).
- `ValidationError.prototype.toJSON()` never serializes raw `issue.input` or non-serializable `issue.requirement` functions.

### What is not redacted

- Messages you write yourself, and translated messages (for example from `@valibot/i18n`), are shown as written. Do not include the received value in them.
- Field names are part of the output, including keys that users choose in a `v.record`.
- `error.details` holds the original Valibot issues, including the input. Log `error.message` or `error.toJSON()` instead.

## Reporting a Vulnerability

Please report security vulnerabilities privately via [GitHub Security Advisories](https://github.com/nimaebra/valibot-validation-error/security/advisories/new) rather than opening a public issue. Include a minimal reproduction, affected version, and expected vs. actual behavior.
