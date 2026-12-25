import * as v from 'valibot';
import { toProblemDetailsResponse } from '../src/http.js';

const OrderSchema = v.object({
  customer: v.object({ email: v.pipe(v.string(), v.email()) }),
  items: v.pipe(
    v.array(v.object({ sku: v.string(), qty: v.pipe(v.number(), v.minValue(1)) })),
    v.minLength(1),
  ),
});

/** Example Next.js App Router POST handler returning RFC 9457 Problem Details Response. */
export async function POST(req: Request): Promise<Response> {
  const body: unknown = await req.json();
  const result = v.safeParse(OrderSchema, body);
  if (!result.success) {
    return toProblemDetailsResponse(result.issues, {
      status: 422,
      instance: new URL(req.url).pathname,
      extensions: { requestId: req.headers.get('x-request-id') ?? undefined },
    });
  }
  return Response.json({ ok: true, order: result.output });
}
