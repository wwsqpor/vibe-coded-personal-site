import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

// Tests reuse the app's Vite config (React plugin, "@/..." imports).
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      restoreMocks: true,
    },
  }),
);
