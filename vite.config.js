import { defineConfig } from 'vite';

export default defineConfig({
  // Relative URLs, so the build works at https://<owner>.github.io/<repo>/ and anywhere else.
  base: './',
  // three.js alone is over the default 500 kB warning limit.
  build: { chunkSizeWarningLimit: 800 },
});
