import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    exclude: ['node_modules', 'dist', 'test/bundle-size.test.ts'],
    typecheck: {
      include: ['test/**/*.test-d.ts'],
    },
  },
});
