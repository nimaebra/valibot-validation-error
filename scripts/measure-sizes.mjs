import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** What each published size figure imports. Keep in step with `test/bundle-size.test.ts`. */
const FIXTURES = {
  minimal: "export { fromValiError } from './dist/index.js';",
  core: "import * as all from './dist/index.js'; export default all;",
  standardSchema: "export { fromStandardResult } from './dist/standard-schema.js';",
  http: "export { toProblemDetails } from './dist/http.js';",
  cli: "export { formatCliError } from './dist/cli.js';",
  oneLocale:
    "export { createMessageBuilder } from './dist/index.js'; export { de } from './dist/i18n.js';",
  allLocales: "export { createLocalizedMessageBuilder, de } from './dist/i18n.js';",
};

async function gzipBytes(contents) {
  const result = await build({
    stdin: { contents, resolveDir: root, sourcefile: 'fixture.ts' },
    bundle: true,
    minify: true,
    treeShaking: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    write: false,
  });
  return gzipSync(Buffer.from(result.outputFiles[0].text, 'utf8')).byteLength;
}

/** Minified and gzipped bytes per import, measured from `dist`. Run `pnpm build` first. */
export async function measureSizes() {
  const entries = await Promise.all(
    Object.entries(FIXTURES).map(async ([name, source]) => [name, await gzipBytes(source)]),
  );
  return Object.fromEntries(entries);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.table(await measureSizes());
}
