import * as v from 'valibot';
import { assertValid, unwrapResult } from '../src/index.js';

const UserSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  role: v.picklist(['admin', 'member']),
});

/** Unwrap validated output or throw a privacy-safe ValidationError. */
export function parseUserOrThrow(payload: unknown): v.InferOutput<typeof UserSchema> {
  return unwrapResult(v.safeParse(UserSchema, payload), { prefix: 'Invalid user' });
}

const ok = v.safeParse(UserSchema, { email: 'alice@example.com', role: 'admin' });
assertValid(ok, { prefix: 'Invalid user' });
console.log(ok.output.email);
