import v = require('valibot');
import lib = require('valibot-validation-error');
import http = require('valibot-validation-error/http');

const result = v.safeParse(v.object({ n: v.number() }), { n: 'x' });
const err: lib.ValidationError | null = lib.fromResult(result);
if (!err || http.toProblemDetails(err).errors[0]?.pointer !== '/n') throw new Error('CJS broken');
