# Key Facts

Ports, environment variables, external services, and configuration that's easy to forget.

## Ports
| Service | Port |
|---|---|
| Client (Vite dev) | 5173 |
| Server (Express dev) | 3001 |

## Environment variables
| Variable | Where | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | client `.env` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | client `.env` | Supabase anon key (public) |
| `VITE_API_URL` | client `.env` | Express API base URL |
| `SUPABASE_URL` | server `.env` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | server `.env` | Service-role key (secret — never expose to client) |
| `ANTHROPIC_API_KEY` | server `.env` | Anthropic API key |
| `CORS_ORIGIN` | server `.env` | Frontend origin for CORS (e.g. `http://localhost:5173`) |
| `PORT` | server `.env` | Express port (default: 3001) |

## External services
| Service | Purpose | Docs |
|---|---|---|
| Supabase | Auth + Postgres database | supabase.com |
| Anthropic | AI plan generation (`claude-sonnet-4-6`) | console.anthropic.com |
| Vercel | Frontend deployment | vercel.com |
| Railway | Backend deployment | railway.app |

## Supabase notes
- Auth trigger `on_auth_user_created` → `handle_new_user()` auto-creates a `profiles` row on signup
- RLS helper function `user_org_id()` is `SECURITY DEFINER` — runs as DB owner
- PgBouncer connection pooling: enable in Supabase dashboard → Settings → Database before production launch
- Demo project: set `is_demo = true` on the seed project row; it bypasses org scoping in all RLS policies

## Anthropic notes
- Model: `claude-sonnet-4-6`
- `temperature: 0` for deterministic JSON output
- `max_tokens: 4096` — typical response is ~1,200 tokens
- Plan parser strips markdown fences before `JSON.parse`
- One retry on Zod validation failure with correction prompt
