import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    // The client contract test loads the desktop app's preload API
    alias: { electron: fileURLToPath(new URL('./test/fakeElectron.ts', import.meta.url)) },
  },
  test: { testTimeout: 30_000, hookTimeout: 60_000 },
});
