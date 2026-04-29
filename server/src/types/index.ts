import type { Profile } from '@creativeops/shared';
import type { Request } from 'express';

/**
 * Augment Express's Request interface globally so that after verifyJWT runs,
 * userId and profile are available on every request handler typed with Request.
 *
 * @types/express declares `interface Request extends Express.Request { ... }`
 * so anything added to `namespace Express { interface Request }` is merged in.
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId: string;
      profile: Profile;
    }
  }
}

/**
 * AuthRequest is kept as a convenience alias.
 * Since Express.Request is now augmented, AuthRequest === Request.
 */
export type AuthRequest = Request;
