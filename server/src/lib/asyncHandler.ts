import type { RequestHandler, Request, Response, NextFunction } from 'express';

/**
 * Wraps an async Express route handler so any unhandled promise rejection
 * is forwarded to the global errorHandler middleware registered in app.ts.
 *
 * Usage:
 *   router.get('/path', asyncHandler(async (req, res) => { ... }));
 */
export const asyncHandler =
  (fn: RequestHandler): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    void Promise.resolve(fn(req, res, next)).catch(next);
  };
