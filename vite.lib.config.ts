import { defineConfig } from 'vite';

// Standalone, UI-free media library: `npm run build:lib` → dist-lib/
export default defineConfig({
  build: {
    outDir: 'dist-lib',
    lib: { entry: 'src/media/index.ts', formats: ['es'], fileName: 'kbwd-media' },
  },
  worker: { format: 'es' },
});
