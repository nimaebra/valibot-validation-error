import * as v from 'valibot';
import { toFieldErrors, toFirstFieldError, toNestedErrors } from '../src/index.js';

const OrderFormSchema = v.pipe(
  v.object({
    email: v.pipe(v.string(), v.email(), v.minLength(10)),
    items: v.pipe(v.array(v.object({ sku: v.pipe(v.string(), v.minLength(4)) })), v.minLength(2)),
  }),
  v.check(() => false, 'Order total mismatch'),
);

const result = v.safeParse(OrderFormSchema, {
  email: 'a@b',
  items: [{ sku: 'x' }],
});

if (!result.success) {
  console.log('all:', toFieldErrors(result.issues, { rootKey: '$form' }));
  console.log('first:', toFirstFieldError(result.issues, { rootKey: '$form' }));
  console.log('nested:', toNestedErrors(result.issues));
}
