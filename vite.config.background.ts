import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'dist1',
    lib: {
      entry: resolve(__dirname, 'src/background/background.ts'),
      formats: ['es'],
      fileName: () => 'background/service-worker.js'
    },
    rollupOptions: {
      output: {
        entryFileNames: 'background/service-worker.js'
      }
    },
    emptyOutDir: false,
    minify: false,
    sourcemap: true
  }
});
