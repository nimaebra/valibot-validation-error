import * as v from 'valibot';
import { fromResult } from '../src/index.js';

const OrderSchema = v.object({
  items: v.array(
    v.object({
      sku: v.pipe(v.string(), v.minLength(3)),
      qty: v.pipe(v.number(), v.minValue(1)),
    }),
  ),
});

const result = v.safeParse(OrderSchema, {
  items: [{ sku: 'A', qty: 0 }],
});

if (!result.success) {
  const err = fromResult(result, { prefix: 'Order rejected' });
  console.log(err.message);
  console.log(err.toFieldErrors());
}
