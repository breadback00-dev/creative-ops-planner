/**
 * Must be the FIRST import in index.ts.
 *
 * TypeScript (CommonJS output) hoists all `import` statements to the top,
 * so if dotenv is called as a function after imports it runs too late.
 * Putting dotenv here means require('./loadEnv') runs before anything else.
 */
import { config } from 'dotenv';
import { resolve } from 'path';

// Use override: true so .env.local values always win over system env vars
// (avoids silent failures when a stale system var shadows the real key)

// Monorepo root (when running via `npm run dev` from server/)
config({ path: resolve(process.cwd(), '../.env.local'), override: true });
config({ path: resolve(process.cwd(), '../.env') });

// Fallback for production (Railway — env vars injected directly, no file needed)
config({ path: resolve(process.cwd(), '.env.local'), override: true });
config({ path: resolve(process.cwd(), '.env') });
