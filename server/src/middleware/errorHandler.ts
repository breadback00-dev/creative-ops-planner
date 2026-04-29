import type { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  const status = (err as NodeJS.ErrnoException & { status?: number }).status ?? 500;
  const message = status < 500 ? err.message : 'Internal server error';

  // Only expose stack traces in development
  const body: Record<string, unknown> = { message };
  if (env.NODE_ENV === 'development') {
    body.stack = err.stack;
  }

  res.status(status).json(body);
}
