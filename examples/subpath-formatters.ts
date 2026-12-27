import * as v from 'valibot';
import { createCliFormatter } from '../src/cli.js';
import { createHttpFormatter } from '../src/http.js';
import { de } from '../src/i18n.js';

export const httpError = createHttpFormatter({
  type: 'https://api.example.com/errors/validation',
  status: 422,
  headers: { 'x-api-version': '1' },
  extensions: { service: 'billing' },
});

export const cliError = createCliFormatter({
  locale: de,
  groupByPath: true,
  showMetadata: true,
  colors: false,
});

const ConfigSchema = v.object({
  host: v.pipe(v.string(), v.minLength(3)),
  port: v.pipe(v.number(), v.minValue(1024)),
});

const result = v.safeParse(ConfigSchema, { host: 'a', port: 80 });
if (!result.success) {
  console.error(cliError.formatCliError(result));
  console.log(httpError.toProblemDetails(result, { instance: '/config' }));
}
