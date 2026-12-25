import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    exclude: ['node_modules', 'dist', 'website', 'test/bundle-size.test.ts'],
    typecheck: {
      include: ['test/**/*.test-d.ts'],
    },
  },
});
