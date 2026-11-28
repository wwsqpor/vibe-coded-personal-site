import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import siteVault from './build/siteVault';

// https://vitejs.dev/config/
export default defineConfig({
  // siteVault: encrypts the signed-in pages at build time (see build/siteVault.ts).
  plugins: [react(), siteVault()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
