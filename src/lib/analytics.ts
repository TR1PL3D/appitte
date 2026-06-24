// Privacy-respecting, cookieless analytics (APP-8).
//
// Principles:
//   - No cookies, no localStorage, no device fingerprinting, no PII.
//   - Honors the browser's Do Not Track signal (sends nothing when set).
//   - Sends aggregate page views + a small set of funnel events to a
//     configurable, Plausible-compatible endpoint via `navigator.sendBeacon`.
//   - A complete no-op until `NEXT_PUBLIC_ANALYTICS_URL` is configured, so the
//     app ships and runs identically with or without an analytics backend.
//
// Point it at a self-hosted/cloud Plausible or Umami instance by setting
// NEXT_PUBLIC_ANALYTICS_URL (event endpoint) and NEXT_PUBLIC_ANALYTICS_DOMAIN.

const ENDPOINT = process.env.NEXT_PUBLIC_ANALYTICS_URL;
const DOMAIN = process.env.NEXT_PUBLIC_ANALYTICS_DOMAIN;
const DEBUG = process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === "1";

/** The fridge → plan → list funnel, plus the match step in between. */
export type FunnelEvent =
  | "fridge_submitted"
  | "matches_viewed"
  | "plan_updated"
  | "shopping_list_generated";

/** True when the user has asked not to be tracked. We respect it. */
function doNotTrack(): boolean {
  if (typeof navigator === "undefined") return false;
  const dnt =
    navigator.doNotTrack ??
    (typeof window !== "undefined"
      ? (window as { doNotTrack?: string }).doNotTrack
      : undefined);
  return dnt === "1" || dnt === "yes";
}

function send(name: string, props?: Record<string, unknown>): void {
  if (typeof window === "undefined") return; // never on the server
  if (doNotTrack()) return;
  if (DEBUG) console.info("[analytics]", name, props ?? {});
  if (!ENDPOINT) return; // no backend configured -> no-op

  const payload = JSON.stringify({
    name,
    domain: DOMAIN ?? window.location.hostname,
    url: window.location.href,
    referrer: document.referrer || null,
    props: props ?? {},
  });

  // Analytics must never break the app or block navigation.
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(ENDPOINT, payload);
    } else {
      void fetch(ENDPOINT, {
        method: "POST",
        body: payload,
        keepalive: true,
        headers: { "Content-Type": "application/json" },
      });
    }
  } catch {
    /* swallow — telemetry is best-effort */
  }
}

/** Record a page view for the current URL. */
export function trackPageview(): void {
  send("pageview");
}

/** Record a funnel event. */
export function track(
  event: FunnelEvent,
  props?: Record<string, unknown>,
): void {
  send(event, props);
}
