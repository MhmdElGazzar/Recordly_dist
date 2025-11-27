import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    outDir: 'dist1',
    rollupOptions: {
      input: resolve(__dirname, 'src/content/content.ts'),
      output: {
        entryFileNames: 'content/content.js',
        format: 'iife',
        name: 'ContentScript'
      }
    },
    emptyOutDir: false,
    minify: false,
    sourcemap: true
  }
});
