import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Static-ready Vite configuration compatible with Cloudflare Pages and Vercel
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    target: 'es2022',
  },
});
