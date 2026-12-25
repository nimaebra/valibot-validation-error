import * as v from 'valibot';
import { formatCliError } from '../src/cli.js';

const EnvSchema = v.object({
  PORT: v.pipe(v.number(), v.minValue(1)),
  DATABASE_URL: v.pipe(v.string(), v.url()),
});

const result = v.safeParse(EnvSchema, {
  PORT: 0,
  DATABASE_URL: 'not-a-url',
});

if (!result.success) {
  console.error(
    formatCliError(result.issues, {
      header: 'Invalid environment variables',
      showMetadata: true,
    }),
  );
}
