/**
 * PostHog client-side analytics.
 *
 * Initialised once from VITE_POSTHOG_API_KEY.
 * All exports are safe no-ops when the key is absent.
 */
import posthog from 'posthog-js';

const apiKey = import.meta.env.VITE_POSTHOG_API_KEY as string | undefined;

if (apiKey) {
  posthog.init(apiKey, {
    api_host:           import.meta.env.VITE_POSTHOG_HOST ?? 'https://eu.posthog.com',
    capture_pageview:   true,
    autocapture:        false,   // manual events only — avoids scraping brief text
    persistence:        'localStorage',
    respect_dnt:        true,
  });
}

export { posthog };

export function identifyUser(
  userId: string,
  properties?: { email?: string; name?: string; job_title?: string },
): void {
  if (!apiKey) return;
  posthog.identify(userId, properties);
}

export function resetIdentity(): void {
  if (!apiKey) return;
  posthog.reset();
}
