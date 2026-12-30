import * as v from 'valibot';
import { getFieldErrors, hasFieldError } from '../src/index.js';

const CheckoutSchema = v.object({
  email: v.pipe(v.string(), v.email()),
  address: v.object({ street: v.pipe(v.string(), v.nonEmpty()), zip: v.string() }),
});

const result = v.safeParse(CheckoutSchema, { email: 'a@b.co', address: { street: '' } });

// Which step of a multi-step form still needs attention?
for (const step of ['email', 'address']) {
  console.log(step, hasFieldError(result, step, { includeNested: true }) ? 'has errors' : 'ok');
}
console.log(getFieldErrors(result, 'address', { includeNested: true }));
