import * as v from 'valibot';
import { describe, expectTypeOf, it } from 'vitest';
import { type CliErrorFormatter, createCliFormatter, formatCliError } from '../src/cli.js';
import {
  createHttpFormatter,
  type HttpErrorFormatter,
  toProblemDetailsResponse,
} from '../src/http.js';
import {
  createLocalizedMessageBuilder,
  de,
  getLocalePreset,
  type LocalePreset,
} from '../src/i18n.js';
import {
  assertValid,
  createFormatter,
  fromIssues,
  fromResult,
  fromValiError,
  fromValiIssue,
  getFieldError,
  getFieldErrors,
  hasFieldError,
  type MessageBuilder,
  mergeValidationErrors,
  type NestedValidationErrors,
  type SafeParseResultLike,
  toFirstFieldError,
  toNestedErrors,
  unwrapResult,
  type ValidationError,
  type ValidationErrorFormatter,
  type ValiErrorLike,
} from '../src/index.js';
import { fromStandardResult, parseStandard } from '../src/standard-schema.js';

const Schema = v.object({
  email: v.pipe(v.string(), v.email()),
  age: v.number(),
});

describe('type compatibility with real valibot v1', () => {
  it('ValiError and SafeParseResult are assignable to structural types', () => {
    expectTypeOf<v.ValiError<typeof Schema>>().toMatchTypeOf<ValiErrorLike>();
    expectTypeOf<v.SafeParseResult<typeof Schema>>().toMatchTypeOf<SafeParseResultLike>();
  });

  it('preserves narrowed Valibot issue types on ValidationError.details', () => {
    type SchemaIssue = v.InferIssue<typeof Schema>;
    const err = {} as v.ValiError<typeof Schema>;
    const wrapped = fromValiError(err);
    expectTypeOf(wrapped).toEqualTypeOf<ValidationError<SchemaIssue>>();
    expectTypeOf(wrapped.details).toEqualTypeOf<readonly SchemaIssue[]>();

    const single = fromValiIssue(err.issues[0]);
    expectTypeOf(single).toEqualTypeOf<ValidationError<SchemaIssue>>();

    const batch = fromIssues(err.issues);
    expectTypeOf(batch).toEqualTypeOf<ValidationError<SchemaIssue>>();
  });

  it('narrows fromResult overloads accurately', () => {
    const res = v.safeParse(Schema, { email: 'a', age: 1 });
    const maybeErr = fromResult(res);
    expectTypeOf(maybeErr).toEqualTypeOf<ValidationError<v.InferIssue<typeof Schema>> | null>();

    if (!res.success) {
      const guaranteedErr = fromResult(res);
      expectTypeOf(guaranteedErr).toEqualTypeOf<ValidationError<v.InferIssue<typeof Schema>>>();
    } else {
      const guaranteedNull = fromResult(res);
      expectTypeOf(guaranteedNull).toEqualTypeOf<null>();
    }
  });

  it('typechecks StandardSchemaV1 results from valibot', () => {
    const result = Schema['~standard'].validate({ email: 'a', age: 1 });
    if (!(result instanceof Promise)) {
      const err = fromStandardResult(result);
      expectTypeOf(err).toEqualTypeOf<ValidationError | null>();
    }
  });

  it('typechecks cli and i18n subpaths', () => {
    const err = {} as v.ValiError<typeof Schema>;
    const res = v.safeParse(Schema, { email: 'a', age: 1 });
    expectTypeOf(formatCliError(err)).toEqualTypeOf<string>();
    expectTypeOf(formatCliError(res, { groupByPath: true })).toEqualTypeOf<string>();
    expectTypeOf(formatCliError(err.issues, { colors: false })).toEqualTypeOf<string>();
    expectTypeOf(getLocalePreset('de-DE')).toEqualTypeOf<LocalePreset>();
    expectTypeOf(createLocalizedMessageBuilder(de)).toEqualTypeOf<MessageBuilder>();
    expectTypeOf(createLocalizedMessageBuilder('fa-IR')).toEqualTypeOf<MessageBuilder>();
  });

  it('typechecks v1.1.0 formatter, structured, and http response helpers', () => {
    const fmt = createFormatter({ prefix: 'API' });
    expectTypeOf(fmt).toEqualTypeOf<ValidationErrorFormatter>();

    const res = v.safeParse(Schema, { email: 'a', age: 1 });
    if (!res.success) {
      const err = fmt.fromResult(res);
      expectTypeOf(err).toEqualTypeOf<ValidationError<v.InferIssue<typeof Schema>>>();
      expectTypeOf(toFirstFieldError(res.issues)).toEqualTypeOf<Record<string, string>>();
      expectTypeOf(toNestedErrors(res.issues)).toEqualTypeOf<NestedValidationErrors>();
      expectTypeOf(toProblemDetailsResponse(res.issues)).toEqualTypeOf<Response>();
    } else {
      expectTypeOf(fmt.fromResult(res)).toEqualTypeOf<null>();
    }
  });

  it('typechecks v1.2.0 unwrapResult, assertValid, mergeValidationErrors, lookups, and subpath factories', () => {
    const res = v.safeParse(Schema, { email: 'a@b.com', age: 21 });
    expectTypeOf(unwrapResult(res)).toEqualTypeOf<v.InferOutput<typeof Schema>>();

    assertValid(res);
    expectTypeOf(res.output).toEqualTypeOf<v.InferOutput<typeof Schema>>();

    const fmt: ValidationErrorFormatter = createFormatter({ rootKey: '$form' });
    const res2 = v.safeParse(Schema, { email: 'a@b.com', age: 21 });
    fmt.assertValid(res2);
    expectTypeOf(res2.output).toEqualTypeOf<v.InferOutput<typeof Schema>>();

    const res3 = v.safeParse(Schema, { email: 'a@b.com', age: 21 });
    expectTypeOf(mergeValidationErrors({ a: res3 })).toEqualTypeOf<ValidationError | null>();
    expectTypeOf(getFieldError(res3, 'email')).toEqualTypeOf<string | undefined>();
    expectTypeOf(getFieldErrors(res3, 'email')).toEqualTypeOf<string[]>();
    expectTypeOf(hasFieldError(res3, 'email')).toEqualTypeOf<boolean>();

    expectTypeOf(createHttpFormatter({ status: 422 })).toEqualTypeOf<HttpErrorFormatter>();
    expectTypeOf(createCliFormatter({ locale: de })).toEqualTypeOf<CliErrorFormatter>();
  });

  it('typechecks v1.3.0 nested lookups and parseStandard', () => {
    const res = v.safeParse(Schema, { email: 'a@b.com', age: 21 });
    expectTypeOf(getFieldErrors(res, 'a', { includeNested: true })).toEqualTypeOf<string[]>();
    expectTypeOf(
      createFormatter().hasFieldError(res, 'a', { includeNested: true }),
    ).toEqualTypeOf<boolean>();
    expectTypeOf(parseStandard(Schema, {})).toEqualTypeOf<Promise<v.InferOutput<typeof Schema>>>();
    const Trimmed = v.pipe(v.string(), v.transform(Number));
    expectTypeOf(parseStandard(Trimmed, '')).toEqualTypeOf<Promise<number>>();
  });
});
