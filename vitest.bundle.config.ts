import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/bundle-size.test.ts'],
  },
});
