import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 3000 },
  // CRA's output folder, kept so existing hosting settings still find it
  build: { outDir: 'build' },
  test: { include: ['src/**/*.test.ts'] },
});
