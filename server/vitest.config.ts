import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    exclude: ['dist/**', 'node_modules/**'],
    // Stub required env vars so Zod validation passes in the test process
    env: {
      NODE_ENV:                'test',
      PORT:                    '3001',
      SUPABASE_URL:            'https://test.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
      ANTHROPIC_API_KEY:       'test-anthropic-key',
      CORS_ORIGIN:             'http://localhost:5173',
      // Optional vars intentionally absent in tests — app must start without them
      // SENTRY_DSN:           (not set)
      // POSTHOG_API_KEY:      (not set)
    },
  },
});
