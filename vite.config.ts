import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The styles go into the page itself, so its outline can be drawn as soon as the
// page arrives instead of after another trip for the stylesheet
const inlineStyles: Plugin = {
  name: 'inline-styles',
  enforce: 'post',
  apply: 'build',
  generateBundle(_, bundle) {
    const page = bundle['index.html'];
    if (page?.type !== 'asset') return;
    page.source = String(page.source).replace(
      /<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g,
      (link, file: string) => {
        const styles = bundle[file];
        if (styles?.type !== 'asset') return link;
        return `<style>${String(styles.source)}</style>`;
      }
    );
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), inlineStyles],
  server: { port: 3000 },
  // CRA's output folder, kept so existing hosting settings still find it
  build: { outDir: 'build' },
  test: { include: ['src/**/*.test.ts'] },
});
