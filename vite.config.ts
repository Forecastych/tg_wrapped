import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// base: './' чтобы сборка работала и на GitHub Pages (/tg_wrapped/), и как просто открытый файл.
export default defineConfig({
  base: './',
  plugins: [svelte()],
  worker: { format: 'es' },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
