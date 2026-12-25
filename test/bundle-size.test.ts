import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '..');

async function bundleSize(entryContents: string): Promise<{ code: string; gzipBytes: number }> {
  const result = await build({
    stdin: {
      contents: entryContents,
      resolveDir: root,
      sourcefile: 'fixture.ts',
    },
    bundle: true,
    minify: true,
    treeShaking: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    write: false,
  });

  const code = result.outputFiles[0]?.text ?? '';
  const gzipBytes = gzipSync(Buffer.from(code, 'utf8')).byteLength;
  return { code, gzipBytes };
}

describe('bundle size & tree-shaking budgets', () => {
  it('generates all expected dist artifacts', () => {
    for (const file of [
      'dist/index.js',
      'dist/index.cjs',
      'dist/index.d.ts',
      'dist/index.d.cts',
      'dist/standard-schema.js',
      'dist/standard-schema.cjs',
      'dist/standard-schema.d.ts',
      'dist/standard-schema.d.cts',
      'dist/http.js',
      'dist/http.cjs',
      'dist/http.d.ts',
      'dist/http.d.cts',
      'dist/cli.js',
      'dist/cli.cjs',
      'dist/cli.d.ts',
      'dist/cli.d.cts',
      'dist/i18n.js',
      'dist/i18n.cjs',
      'dist/i18n.d.ts',
      'dist/i18n.d.cts',
    ]) {
      expect(fs.existsSync(path.join(root, file)), `missing ${file}`).toBe(true);
    }
  });

  it('tree-shakes unused helpers and meets gzip size budgets', async () => {
    const minimal = await bundleSize(`
      import { fromValiError } from './dist/index.js';
      export { fromValiError };
    `);
    const fullCore = await bundleSize(`
      import * as all from './dist/index.js';
      export default all;
    `);
    const std = await bundleSize(`
      import { fromStandardResult } from './dist/standard-schema.js';
      export { fromStandardResult };
    `);
    const http = await bundleSize(`
      import { toProblemDetails } from './dist/http.js';
      export { toProblemDetails };
    `);
    const cli = await bundleSize(`
      import { formatCliError } from './dist/cli.js';
      export { formatCliError };
    `);
    const i18nDe = await bundleSize(`
      import { createLocalizedMessageBuilder, de } from './dist/i18n.js';
      export { createLocalizedMessageBuilder, de };
    `);

    console.log(
      `[bundle-size] minimal(fromValiError): ${minimal.gzipBytes}B | fullCore: ${fullCore.gzipBytes}B | standard-schema: ${std.gzipBytes}B | http: ${http.gzipBytes}B | cli: ${cli.gzipBytes}B | i18n(de): ${i18nDe.gzipBytes}B`,
    );

    expect(minimal.code).not.toContain('toProblemDetails');
    expect(minimal.code).not.toContain('toProblemDetailsResponse');
    expect(minimal.code).not.toContain('fromStandardIssues');
    expect(minimal.code).not.toContain('isValiErrorLike');
    expect(minimal.code).not.toContain('formatCliError');
    expect(minimal.code).not.toContain('getLocalePreset');
    expect(minimal.code).not.toContain('createFormatter');
    expect(minimal.code).not.toContain('toNestedErrors');
    expect(minimal.code).not.toContain('toFirstFieldError');
    expect(minimal.code).not.toContain('\u001b[');
    expect(i18nDe.code).not.toContain('خطای اعتبارسنجی');
    expect(i18nDe.code).not.toContain('検証エラー');
    expect(minimal.gzipBytes).toBeLessThanOrEqual(3250);
    expect(fullCore.gzipBytes).toBeLessThanOrEqual(4500);
  });
});
