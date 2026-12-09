import { InjectionToken } from '@angular/core';
import { NgGa4Consent } from './consent';
import { NgGa4EnhancedMeasurement } from './enhanced-measurement';

/**
 * Options for the `_ga` cookie this library writes when `writeGaCookie` is
 * truthy. All fields are optional — `{}` writes with every default gtag itself
 * would use.
 */
export interface NgGa4CookieOptions {
    /**
     * Explicit cookie domain, e.g. `'.example.com'`. Skips discovery entirely:
     * no probe cookie is written, and a site whose probes are blocked still gets
     * a correctly-scoped `_ga`. Set this if you know your registrable domain.
     */
    domain?: string;
    /**
     * Cookie attributes replacing the defaults (`SameSite=Lax`, plus `Secure` on
     * HTTPS). For example `'SameSite=None; Secure'` for a cross-site iframe embed.
     */
    flags?: string;
    /** Lifetime in seconds. Defaults to 63072000 — two years, as gtag uses. */
    maxAgeSeconds?: number;
}

export interface NgGa4Config {
    measurementId: string;
    apiSecret: string;
    enabled: boolean;
    isExtension: boolean;
    siteUrl?: string;
    debug?: boolean;
    appVersion?: string;
    /**
     * Network transport for hits, debug ones included.
     * - 'beacon' (default): navigator.sendBeacon, falling back to fetch(keepalive) then XHR.
     *   Survives page/tab unload, so events fired right before the user leaves are not lost.
     * - 'xhr': Angular HttpClient (XHR). Goes through the app's HTTP interceptors (retry),
     *   but in-flight requests are aborted when the document unloads. Needs
     *   provideHttpClient() on Angular 16–20; 21+ provides HttpClient by default.
     * The hide-time engagement event always takes the 'beacon' chain. In debug mode the
     * validation request is a separate HttpClient call.
     *
     * Both batch events (see `batchDelayMs`). Under 'xhr' a batch goes out through
     * HttpClient, but a batch sent as the page is hidden or closed takes the 'beacon'
     * chain, like the hide-time engagement event.
     */
    transport?: 'beacon' | 'xhr';

    /**
     * How long, in milliseconds, an event waits for others to share its request.
     * Default `300`. The Measurement Protocol takes up to 25 events per request, so a
     * route change plus a few custom events goes out as one request rather than one
     * each (and, with an `application/json` body, a CORS preflight each).
     *
     * A batch is sent sooner when it reaches 25 events, when the page is hidden or
     * torn down (`visibilitychange` → hidden, `pagehide`), and when the service is
     * destroyed. `0` still batches calls made in the same task. A negative or
     * non-numeric value falls back to the default.
     */
    batchDelayMs?: number;
    /**
     * Where the client ID comes from on web. Ignored when `isExtension` is true —
     * there is no `_ga` cookie on a `chrome-extension://` origin.
     *
     * - `'auto'` (default): the `_ga` cookie if present and well-formed, else
     *   this library's own stored ID (minted if none exists yet). An adopted
     *   cookie ID is never persisted — `_ga` remains its only store — so
     *   deleting the cookie falls back to the library's own ID again, the
     *   same way gtag.js itself mints a fresh client ID once `_ga`
     *   disappears. A site also running gtag.js shares one identity with it
     *   for as long as `_ga` exists; removing gtag.js flips returning users
     *   back to their pre-adoption identity, once.
     * - `'cookie'`: `_ga` is authoritative, and one is minted in gtag's format if
     *   absent. Implies `writeGaCookie` — choosing this source is itself the
     *   opt-in to setting a cookie. Note that it deliberately ignores an existing
     *   stored ID, which re-identifies that user once.
     * - `'storage'`: `localStorage` only. The behaviour of every version before
     *   this one.
     */
    clientIdSource?: 'auto' | 'cookie' | 'storage';

    /**
     * Write `_ga` when it is absent or unreadable, on the registrable domain,
     * with gtag's two-year expiry by default. A `_ga` this library wrote itself
     * is rewritten once per page load with the same client ID, so — like
     * gtag.js, which rewrites it on every hit — the expiry counts from the
     * user's last visit, not from when the cookie was first set. Only that envelope — name, domain, expiry —
     * is gtag's format: the value written is whatever client ID this library
     * already has. A genuinely new install mints one in gtag's own numeric
     * `<random>.<seconds>` shape — there is no identity to preserve there, so
     * no reason to write a shape `gtag.js` might reject and rewrite. An
     * existing user upgrading from a version before this shape change keeps
     * their previously stored `crypto.randomUUID()` as-is; reusing rather
     * than replacing it is deliberate, to avoid re-identifying the user. Off
     * by default: this library does not set a cookie unless asked. Denying
     * `analyticsStorage` via `consent` suppresses this write and deletes any
     * cookie already present. Ignored for
     * `'storage'` and for extensions; implied by `'cookie'`.
     *
     * Truthiness governs whether the cookie is written — `{}` writes with all
     * defaults, `false` or omitted writes nothing. Reading `_ga` remains
     * governed by `clientIdSource`; this option only ever controls the write
     * direction, hence the name.
     *
     * An ID adopted from an existing `_ga` cookie is never written back out
     * under this option, no matter how it is configured: doing so would
     * resurrect a cookie a user (or their consent tool) deleted after this
     * library adopted it. This option only ever publishes an ID the library
     * minted itself.
     */
    writeGaCookie?: boolean | NgGa4CookieOptions;

    /**
     * Send an event when the page actually hides (a tab switch or close) or is
     * torn down (`pagehide`), carrying the engagement time accrued since the
     * last hit — without it, a single-page visit reports ~0 ms of engagement
     * however long the user actually stayed. Default `true`.
     *
     * Raises GA4's average engagement time. It does not affect engaged
     * sessions, engagement rate or bounce rate on a Measurement-Protocol-only
     * property — see
     * https://github.com/streamvessel/ng-ga4/blob/master/projects/ng-ga4/docs/limitations.md
     *
     * Losing focus alone (e.g. alt-tab) stops the clock the same way but does
     * not send this event; the accrued time rides out on the next hit or the
     * eventual hide. Always sent over the unload-safe transport chain
     * (`sendBeacon` → `fetch(keepalive)` → XHR), regardless of the configured
     * `transport`. See
     * https://github.com/streamvessel/ng-ga4/blob/master/projects/ng-ga4/docs/engagement.md#engagement-time
     * for the full reasoning.
     */
    sendEngagementOnHide?: boolean;

    /**
     * Event name used for that hide-time event. Default `'page_engagement'`.
     * Can't be `user_engagement` — the Measurement Protocol reserves it — so
     * it appears as an ordinary custom event in Events reports. Validated at
     * startup against the Measurement Protocol's naming rules; an invalid or
     * reserved value logs a console warning and falls back to the default.
     * See
     * https://github.com/streamvessel/ng-ga4/blob/master/projects/ng-ga4/docs/engagement.md#engagement-time
     * for the full reasoning.
     */
    engagementEventName?: string;

    /**
     * Initial consent state. Omitting it means `analyticsStorage: 'granted'` with
     * both ad signals unset — exactly the behaviour of every version before this
     * one, so upgrading changes nothing until you call `setConsent()`.
     *
     * Booting with `analyticsStorage: 'denied'` still initialises and still sends;
     * it just never writes to storage, and **deletes anything already stored**
     * from a previous visit. Use `enabled: false` to stop collection itself.
     *
     * **This library does not persist consent state.** Your app owns its banner
     * and already stores the user's choice; a second copy here would be a second
     * source of truth that can disagree with it. Call `setConsent()` on every
     * boot from your own store.
     */
    consent?: NgGa4Consent;

    /**
     * Automatically collected events matching gtag.js's Enhanced Measurement:
     * `scroll`, outbound `click`, `file_download`, `view_search_results`,
     * `form_start`, `form_submit`, and `video_start` / `video_progress` /
     * `video_complete` for native `<video>`. Every flag is off by default, so leaving
     * this out sends exactly what earlier versions sent. See
     * https://github.com/streamvessel/ng-ga4/blob/master/projects/ng-ga4/docs/enhanced-measurement.md
     */
    enhancedMeasurement?: NgGa4EnhancedMeasurement;
}

export const NG_GA4_CONFIG = new InjectionToken<NgGa4Config>('NG_GA4_CONFIG');

export { NgGa4Consent, NgGa4ConsentState } from './consent';
export { NgGa4EnhancedMeasurement } from './enhanced-measurement';
