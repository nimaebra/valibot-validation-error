import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { formatCliError } from '../src/cli.js';
import { toProblemDetails } from '../src/http.js';
import { de } from '../src/i18n.js';
import {
  createFormatter,
  fromResult,
  mergeValidationErrors,
  toArray,
  toFieldErrors,
  toFirstFieldError,
  toFlat,
  toNestedErrors,
} from '../src/index.js';
import { fromStandardResult, type StandardSchemaIssueLike } from '../src/standard-schema.js';

/**
 * Golden outputs first recorded against v1.2.0. A diff here means users see different
 * output: only accept it for a documented bug fix, and list it in CHANGELOG.md.
 */
type Schema = v.GenericSchema;

const objectUnion = v.union([v.object({ a: v.string() }), v.object({ b: v.number() })]);

const CASES: Record<string, { schema: Schema; input: unknown }> = {
  'flat object': {
    schema: v.object({
      email: v.pipe(v.string(), v.email()),
      password: v.pipe(v.string(), v.minLength(10), v.regex(/[!@#$]/, 'must include a symbol')),
      age: v.pipe(v.number(), v.minValue(18)),
    }),
    input: { email: 'SECRET', password: 'pw', age: 3 },
  },
  'nested arrays': {
    schema: v.object({ rows: v.array(v.object({ zip: v.pipe(v.string(), v.minLength(5)) })) }),
    input: { rows: [{ zip: '1' }, { zip: '12345' }, { zip: 2 }] },
  },
  'missing keys': { schema: v.object({ a: v.string(), b: v.number() }), input: {} },
  'strict object': { schema: v.strictObject({ a: v.string() }), input: { a: 'x', extra: 1 } },
  'root primitive': { schema: v.string(), input: 1 },
  'root check': {
    schema: v.pipe(
      v.object({ a: v.string() }),
      v.check(() => false, 'passwords must match'),
    ),
    input: { a: 'x' },
  },
  'forwarded check': {
    schema: v.pipe(
      v.object({ a: v.string(), b: v.string() }),
      v.forward(
        v.check((i) => i.a === i.b, 'must match'),
        ['b'],
      ),
    ),
    input: { a: 'x', b: 'y' },
  },
  'record keys and values': {
    schema: v.record(v.pipe(v.string(), v.minLength(3)), v.number()),
    input: { ab: 'x', 'api-key': 'y' },
  },
  'map and set': {
    schema: v.object({ m: v.map(v.string(), v.number()), s: v.set(v.number()) }),
    input: { m: new Map([['k', 'x']]), s: new Set([1, 'x']) },
  },
  tuple: { schema: v.tuple([v.string(), v.number()]), input: [1, 'x'] },
  picklist: { schema: v.object({ role: v.picklist(['admin', 'user']) }), input: { role: 'x' } },
  'root primitive union': { schema: v.union([v.string(), v.number()]), input: true },
  'root object union': { schema: objectUnion, input: {} },
  'nested primitive union': {
    schema: v.object({ x: v.union([v.string(), v.number()]) }),
    input: { x: true },
  },
  'nested object union': { schema: v.object({ x: objectUnion }), input: { x: {} } },
  'nested object union in array': {
    schema: v.object({ l: v.array(objectUnion) }),
    input: { l: [{}] },
  },
  'nested piped union': {
    schema: v.object({
      auth: v.union([
        v.object({ pw: v.pipe(v.string(), v.email()) }),
        v.object({ pw: v.pipe(v.string(), v.uuid()) }),
      ]),
    }),
    input: { auth: { pw: 'SECRET' } },
  },
  'nested variant': {
    schema: v.object({
      e: v.variant('type', [
        v.object({ type: v.literal('a'), n: v.number() }),
        v.object({ type: v.literal('b'), s: v.string() }),
      ]),
    }),
    input: { e: { type: 'a', n: 'x' } },
  },
  'variant unknown discriminator': {
    schema: v.object({ e: v.variant('type', [v.object({ type: v.literal('a') })]) }),
    input: { e: { type: 'zzz' } },
  },
  'nested intersect': {
    schema: v.object({
      i: v.intersect([v.object({ a: v.string() }), v.object({ b: v.number() })]),
    }),
    input: { i: {} },
  },
  'optional and nullable': {
    schema: v.object({ o: v.optional(v.string()), n: v.nullable(v.number()) }),
    input: { o: 1, n: 'x' },
  },
};

function render(schema: Schema, input: unknown) {
  const result = v.safeParse(schema, input);
  if (result.success) throw new Error('case must fail validation');
  const debug = { includeReceived: true, redactPaths: ['auth.pw', 'email'] };
  return {
    message: fromResult(result).message,
    pointer: fromResult(result, { pathFormat: 'pointer' }).message,
    bracket: fromResult(result, { pathFormat: 'bracket' }).message,
    parent: fromResult(result, { unionStrategy: 'parent' }).message,
    flatten: fromResult(result, { unionStrategy: 'flatten' }).message,
    received: fromResult(result, debug).message,
    german: fromResult(result, de).message,
    limited: fromResult(result, { maxIssuesInMessage: 1 }).message,
    array: toArray(result),
    flat: toFlat(result),
    fields: toFieldErrors(result, { rootKey: '$form' }),
    first: toFirstFieldError(result),
    nested: toNestedErrors(result),
    json: fromResult(result).toJSON(),
    http: toProblemDetails(result, { status: 422 }),
    cli: formatCliError(result, { colors: false, showMetadata: true }),
    cliGrouped: formatCliError(result, { colors: true, groupByPath: true }),
    merged: mergeValidationErrors({ body: result })?.toFieldErrors(),
    formatter: createFormatter({ prefix: 'API' }).fromResult(result).message,
    standard: fromStandardResult({ issues: result.issues as readonly StandardSchemaIssueLike[] })
      .message,
  };
}

describe('golden outputs', () => {
  for (const [name, { schema, input }] of Object.entries(CASES)) {
    it(name, () => {
      expect(render(schema, input)).toMatchSnapshot();
    });
  }
});
