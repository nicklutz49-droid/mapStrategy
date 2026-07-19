import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Build output is one self-contained HTML file (dist/index.html) —
// open it directly in a browser, no server needed.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { target: 'esnext' },
});
