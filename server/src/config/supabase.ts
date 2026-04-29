import { createClient } from '@supabase/supabase-js';
import { env } from './env';

/**
 * Service-role Admin client — bypasses RLS.
 * Used for all server-side DB writes after verifyJWT confirms the caller.
 */
export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession:   false,
    },
  },
);
