import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Pure logic must be fully covered, like the API's domain layer.
const fullyCovered = [
  'src/api/mappers.ts',
  'src/api/measures.ts',
  'src/api/errors.ts',
  'src/api/retry.ts',
  'src/api/searchApi.ts',
  'src/lib/**',
];
const full = { lines: 100, branches: 100, functions: 100, statements: 100 };

export default defineConfig({
  plugins: [react()],
  // 5173 is the River Levels API's default allowed CORS origin, so fail rather than drift to 5174.
  server: { port: 5173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  // maplibre-gl alone is about 1 MB minified. It loads only with the map page (see App.tsx).
  build: { chunkSizeWarningLimit: 1100 },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['test/setup.ts'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: ['src/main.tsx', 'src/vite-env.d.ts', 'src/**/*.test.{ts,tsx}'],
      reporter: ['text', 'html'],
      thresholds: Object.fromEntries(fullyCovered.map((glob) => [glob, full])),
    },
  },
});
