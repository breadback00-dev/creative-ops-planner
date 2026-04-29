/**
 * Server-side PostHog analytics.
 *
 * Initialised once from env.POSTHOG_API_KEY.
 * Every exported function is a no-op when the key is absent so the app
 * starts cleanly in dev/test without a real PostHog project.
 */
import { PostHog } from 'posthog-node';
import { env } from '../config/env';

let _client: PostHog | null = null;

function getClient(): PostHog | null {
  if (!env.POSTHOG_API_KEY) return null;
  if (!_client) {
    _client = new PostHog(env.POSTHOG_API_KEY, {
      host: 'https://eu.posthog.com',   // switch to app.posthog.com for US region
      flushAt: 20,
      flushInterval: 5_000,
    });
  }
  return _client;
}

export function trackEvent(
  distinctId: string,
  event: string,
  properties?: Record<string, unknown>,
): void {
  const client = getClient();
  if (!client) return;
  client.capture({ distinctId, event, properties });
}

/** Call once on graceful shutdown so queued events are flushed. */
export async function shutdownAnalytics(): Promise<void> {
  if (_client) {
    await _client.shutdown();
  }
}
