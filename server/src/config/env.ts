import { z } from 'zod';

const schema = z.object({
  NODE_ENV:                   z.enum(['development', 'production', 'test']).default('development'),
  PORT:                       z.coerce.number().default(3001),
  CORS_ORIGIN:                z.string().default('http://localhost:5173'),
  SUPABASE_URL:               z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY:  z.string().min(1),
  ANTHROPIC_API_KEY:          z.string().min(1),
  // Optional observability — app starts fine without these
  SENTRY_DSN:                 z.string().url().optional(),
  POSTHOG_API_KEY:            z.string().min(1).optional(),
});

const result = schema.safeParse(process.env);

if (!result.success) {
  // eslint-disable-next-line no-console
  console.error('❌ Invalid environment variables:');
  // eslint-disable-next-line no-console
  console.error(result.error.format());
  process.exit(1);
}

export const env = result.data;
