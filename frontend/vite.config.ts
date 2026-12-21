import path from 'path';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: Number(env.VITE_PORT || env.PORT || 3000),
        host: env.VITE_HOST || '0.0.0.0',
      },
      plugins: [react()],
      resolve: {
        alias: {
          '@': path.dirname(fileURLToPath(import.meta.url)),
        }
      }
    };
});
