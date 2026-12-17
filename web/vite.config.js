import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// En desarrollo, /api y /_ se redirigen a PocketBase (npm run dev + pocketbase serve).
export default defineConfig({
  plugins: [svelte()],
  server: {
    proxy: {
      '/api': { target: 'http://127.0.0.1:8090', ws: true },
      '/_': 'http://127.0.0.1:8090',
    },
  },
  build: { outDir: 'dist', emptyOutDir: true },
});
