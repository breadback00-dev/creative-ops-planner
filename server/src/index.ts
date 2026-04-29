import './loadEnv';       // ← MUST be first: loads .env.local before any other module
import './config/env';   // Validate env vars — exits process on failure

import * as Sentry from '@sentry/node';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './lib/logger';
import { shutdownAnalytics } from './lib/analytics';

// ── Sentry — init before Express app is created ────────────────────────────
// No-op if SENTRY_DSN is not set (local dev / CI without real credentials)
if (env.SENTRY_DSN) {
  Sentry.init({
    dsn:              env.SENTRY_DSN,
    environment:      env.NODE_ENV,
    tracesSampleRate: env.NODE_ENV === 'production' ? 0.1 : 1.0,
    integrations:     [Sentry.httpIntegration()],
  });
  logger.info('Sentry initialized');
}

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, env: env.NODE_ENV }, 'CreativeOps API started');
});

// ── Graceful shutdown ──────────────────────────────────────────────────────
async function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down gracefully…');
  server.close(async () => {
    await shutdownAnalytics();
    process.exit(0);
  });
  // Force-exit after 10 s if connections are still open
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT',  () => void shutdown('SIGINT'));
