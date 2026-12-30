import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { content } from './build/content.ts';

export default defineConfig(({ isSsrBuild }) => ({
  base: process.env.VITE_BASE || '/',
  plugins: [react(), tailwindcss(), content()],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  worker: { format: 'es', plugins: () => [] },
  build: {
    target: 'es2022',
    emptyOutDir: true,
    rolldownOptions: isSsrBuild
      ? {}
      : {
          output: {
            manualChunks(id) {
              if (/node_modules\/(shiki|@shikijs)/.test(id)) return 'shiki';
              if (id.includes('node_modules/valibot')) return 'valibot';
              if (id.includes('node_modules/@base-ui')) return 'ui';
              if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react';
            },
          },
        },
  },
}));
