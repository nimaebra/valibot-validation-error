import * as v from 'valibot';
import { getFieldError, getFieldErrors, hasFieldError } from '../src/index.js';

const SignupSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  password: v.pipe(v.string(), v.minLength(10), v.regex(/[!@#$]/, 'must include a symbol')),
});

const result = v.safeParse(SignupSchema, { email: 'bad', password: 'pw' });

if (hasFieldError(result, 'email')) {
  console.log('email:', getFieldError(result, 'email'));
}
console.log('password:', getFieldErrors(result, 'password'));
