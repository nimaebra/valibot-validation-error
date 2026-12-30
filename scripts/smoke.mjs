// Loads every built entry point as ESM and CJS on the current Node version.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const EXPORTS = {
  index: [
    'fromIssues',
    'fromResult',
    'fromError',
    'createFormatter',
    'unwrapResult',
    'assertValid',
    'mergeValidationErrors',
    'getFieldError',
    'getFieldErrors',
    'hasFieldError',
    'toFieldErrors',
    'toFirstFieldError',
    'toNestedErrors',
  ],
  'standard-schema': ['fromStandardIssues', 'fromStandardResult', 'parseStandard'],
  http: ['toProblemDetails', 'toProblemDetailsResponse', 'createHttpFormatter'],
  cli: ['formatCliError', 'createCliFormatter', 'stripAnsi'],
  i18n: ['createLocalizedMessageBuilder', 'getLocalePreset', 'en', 'de'],
};

for (const [entry, names] of Object.entries(EXPORTS)) {
  const esm = await import(`../dist/${entry}.js`);
  const cjs = require(`../dist/${entry}.cjs`);
  for (const name of names) {
    assert.ok(esm[name], `ESM ${entry} is missing ${name}`);
    assert.ok(cjs[name], `CJS ${entry} is missing ${name}`);
  }
  assert.deepEqual(Object.keys(esm).sort(), Object.keys(cjs).sort(), `${entry} ESM/CJS mismatch`);
}

const { fromIssues } = await import('../dist/index.js');
assert.equal(fromIssues([]).name, 'ValibotValidationError');
console.log('ESM + CJS OK on Node', process.version);
