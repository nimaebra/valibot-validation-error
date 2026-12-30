// Compiled and executed by scripts/check-consumer.mjs against the packed tarball.
import * as v from 'valibot';
import { fromResult, getFieldError, unwrapResult } from 'valibot-validation-error';
import { formatCliError } from 'valibot-validation-error/cli';
import { toProblemDetails } from 'valibot-validation-error/http';
import { de } from 'valibot-validation-error/i18n';
import { fromStandardResult, parseStandard } from 'valibot-validation-error/standard-schema';

const Schema = v.object({ email: v.pipe(v.string(), v.email()) });
const bad = v.safeParse(Schema, { email: 'SECRET' });
if (bad.success) throw new Error('expected failure');

const message: string = fromResult(bad, de).message;
const field: string | undefined = getFieldError(bad, 'email');
const email: string = unwrapResult(v.safeParse(Schema, { email: 'a@b.co' })).email;
const standard = fromStandardResult(await Schema['~standard'].validate({ email: 'SECRET' }));
const parsed: { email: string } = await parseStandard(Schema, { email: 'a@b.co' });
const outputs = [
  message,
  field,
  standard?.message,
  JSON.stringify(toProblemDetails(bad)),
  formatCliError(bad, { colors: false }),
];

if (
  email !== 'a@b.co' ||
  parsed.email !== email ||
  outputs.some((o) => !o || o.includes('SECRET'))
) {
  throw new Error(`unexpected output: ${JSON.stringify(outputs)}`);
}
