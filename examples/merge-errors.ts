import * as v from 'valibot';
import { toProblemDetailsResponse } from '../src/http.js';
import { mergeValidationErrors } from '../src/index.js';

const ParamsSchema = v.object({ id: v.pipe(v.string(), v.uuid()) });
const QuerySchema = v.object({ limit: v.pipe(v.number(), v.minValue(1)) });

/** Combine multiple SafeParseResult sources with immutable leading path prefixes. */
export function validateRequest(params: unknown, query: unknown): Response | null {
  const merged = mergeValidationErrors(
    {
      params: v.safeParse(ParamsSchema, params),
      query: v.safeParse(QuerySchema, query),
    },
    { prefix: 'Request invalid' },
  );
  if (merged) {
    return toProblemDetailsResponse(merged, { status: 422, instance: '/api/items' });
  }
  return null;
}

const errResponse = validateRequest({ id: 'not-a-uuid' }, { limit: 0 });
if (errResponse) {
  console.log(errResponse.status);
}
