import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` で、ダブルクリックで開ける単一HTML（dist/index.html）を出力します
export default defineConfig({
  plugins: [react(), viteSingleFile()],
});
