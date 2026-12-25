import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'standard-schema': 'src/standard-schema.ts',
    http: 'src/http.ts',
    cli: 'src/cli.ts',
    i18n: 'src/i18n.ts',
  },
  format: ['esm', 'cjs'],
  fixedExtension: false,
  dts: true,
  sourcemap: true,
  clean: true,
  target: 'es2022',
  treeshake: true,
  minify: false,
});
