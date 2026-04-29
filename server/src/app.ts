import express from 'express';
import cors from 'cors';
import pinoHttp from 'pino-http';
import { rateLimit } from 'express-rate-limit';
import * as Sentry from '@sentry/node';
import { env } from './config/env';
import { mountRoutes } from './routes';
import { errorHandler } from './middleware/errorHandler';

export function createApp() {
  const app = express();

  // ── Structured logging (first — captures all requests) ─────────────────────
  app.use(pinoHttp({
    transport: env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
    // Don't log health check noise
    autoLogging: { ignore: (req) => req.url === '/api/v1/health' },
  }));

  // ── CORS ────────────────────────────────────────────────────────────────────
  app.use(cors({
    origin:      env.CORS_ORIGIN,
    credentials: true,
  }));

  // ── Body parsing ────────────────────────────────────────────────────────────
  app.use(express.json({ limit: '1mb' }));

  // ── Global rate limiter — 100 req / min per IP ──────────────────────────────
  app.use(rateLimit({
    windowMs:       60 * 1000,
    max:            100,
    standardHeaders: true,
    legacyHeaders:  false,
    skip:           (req) => req.url === '/api/v1/health',
    message:        { message: 'Too many requests, please slow down' },
  }));

  // ── Health check ────────────────────────────────────────────────────────────
  app.get('/api/v1/health', (_req, res) => {
    res.json({ status: 'ok', env: env.NODE_ENV });
  });

  // ── Routes ──────────────────────────────────────────────────────────────────
  mountRoutes(app);

  // ── Sentry error handler (must be after routes, before custom handler) ──────
  if (env.SENTRY_DSN) {
    Sentry.setupExpressErrorHandler(app);
  }

  // ── Custom error handler (must be last) ────────────────────────────────────
  app.use(errorHandler);

  return app;
}
