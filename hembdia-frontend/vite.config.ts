import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');

  // Mock login lets anyone in as any role, so it must never be built for release.
  if (command === 'build' && env.VITE_AUTH_MODE !== 'msal') {
    throw new Error(
      `Build stopped: VITE_AUTH_MODE is "${env.VITE_AUTH_MODE ?? ''}". ` +
        'Builds must use VITE_AUTH_MODE=msal. Mock login is for local development only.',
    );
  }

  return {
    plugins: [react()],
    // The port must match VITE_REDIRECT_URI, so fail rather than pick another one.
    server: { port: 5173, strictPort: true },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      env: { VITE_AUTH_MODE: 'mock' },
    },
  };
});
