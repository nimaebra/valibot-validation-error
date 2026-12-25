import * as v from 'valibot';
import { describe, expectTypeOf, it } from 'vitest';
import { formatCliError } from '../src/cli.js';
import {
  type LocalePreset,
  createLocalizedMessageBuilder,
  de,
  getLocalePreset,
} from '../src/i18n.js';
import {
  type MessageBuilder,
  type SafeParseResultLike,
  type ValiErrorLike,
  type ValidationError,
  fromIssues,
  fromResult,
  fromValiError,
  fromValiIssue,
} from '../src/index.js';
import { fromStandardResult } from '../src/standard-schema.js';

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
    expectTypeOf(formatCliError(err)).toEqualTypeOf<string>();
    expectTypeOf(formatCliError(err.issues, { colors: false })).toEqualTypeOf<string>();
    expectTypeOf(getLocalePreset('de-DE')).toEqualTypeOf<LocalePreset>();
    expectTypeOf(createLocalizedMessageBuilder(de)).toEqualTypeOf<MessageBuilder>();
    expectTypeOf(createLocalizedMessageBuilder('fa-IR')).toEqualTypeOf<MessageBuilder>();
  });
});
