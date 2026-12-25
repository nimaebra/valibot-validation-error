import * as v from 'valibot';
import { de } from '../src/i18n.js';
import { createFormatter } from '../src/index.js';

/** Configure shared defaults once and reuse across converters and structured helpers. */
export const appValidator = createFormatter({
  ...de,
  prefix: 'API-Fehler',
  includeReceived: true,
  redactPaths: ['password', 'auth.*', 'users[*].ssn', '**.apiKey'],
  fallbackMessage: 'Unbekannter Validierungsfehler',
});

const AuthSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  password: v.pipe(v.string(), v.minLength(12)),
  auth: v.object({ token: v.pipe(v.string(), v.email()) }),
});

const result = v.safeParse(AuthSchema, {
  email: 'visible-bad@',
  password: 'short',
  auth: { token: 'sk_live_secret' },
});

if (!result.success) {
  const err = appValidator.fromResult(result);
  console.error(err.toString());
  console.log(appValidator.toFirstFieldError(result.issues));
}
