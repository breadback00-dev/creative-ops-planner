import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';

export default defineConfig({
  plugins: [
    react(),
    // Sentry source maps — only active when SENTRY_AUTH_TOKEN is set (CI/CD)
    sentryVitePlugin({
      org:     process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      // authToken from env — plugin is a no-op if token is absent
      authToken: process.env.SENTRY_AUTH_TOKEN,
      silent:  true,   // suppress warnings in local dev
      disable: !process.env.SENTRY_AUTH_TOKEN,
    }),
  ],
  envDir: '../', // load .env.local from monorepo root
  build: {
    sourcemap: true, // required for Sentry source maps
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
