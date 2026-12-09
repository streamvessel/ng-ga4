# Configuration

> Describes the latest `master`. See [Which version these docs describe](README.md#which-version-these-docs-describe).

## Required

- `measurementId` (`string`): GA4 Measurement ID, e.g. `G-XXXXXXXXX`. It is uppercased before sending. In dev mode or with `debug` on, an ID that isn't `G-` followed by letters and digits logs a warning, since GA4 accepts hits for it and records nothing.
- `apiSecret` (`string`): Measurement Protocol API secret. An empty one logs the same warning.
- `enabled` (`boolean`): whether collection starts on. `false` creates no client ID and writes nothing until `setEnabled(true)`. See [Consent](consent.md).
- `isExtension` (`boolean`): `true` in a Chrome extension, so state goes to `chrome.storage` instead of `localStorage`.

## Optional

- `siteUrl` (`string`): base of `page_location`, e.g. `https://example.com`. Needed in extensions, where the page address is `chrome-extension://…`. Without it, `page_location` is the page's full address.
- `appVersion` (`string`): sent as `app_version` on every event. An `app_version` passed in `trackEvent()` params takes precedence, as do any other params that collide with ones the library sets.
- `transport` (`'beacon' | 'xhr'`, default `'beacon'`): `'beacon'` tries `sendBeacon`, then `fetch` with `keepalive`, then `HttpClient` if your app provides it, so hits survive the page closing. `'xhr'` sends through `HttpClient` and your interceptors, but a request still in flight when the page closes is lost, so a batch sent as the page is hidden or closed takes the `'beacon'` chain. On Angular 16–20, `'xhr'` needs `provideHttpClient()` (or `HttpClientModule`) in your app; without it the library warns and uses `'beacon'`. Angular 21 and later provide `HttpClient` by default. Both batch events (see [Batching](delivery.md#batching)).
- `batchDelayMs` (`number`, default `300`): how long an event waits for others to share its request. See [Batching](delivery.md#batching).
- `debug` (`boolean`, default `false`): see [Debug mode](engagement.md#debug-mode).
- `clientIdSource` (`'auto' | 'cookie' | 'storage'`, default `'auto'`): where the web client ID comes from. See [Client ID and gtag.js](identity.md#client-id-and-gtagjs). An unknown value logs a warning and falls back to `'auto'`, which reads `_ga`. Ignored in extensions.
- `writeGaCookie` (`boolean` or `NgGa4CookieOptions`, default `false`): write a `_ga` cookie when there is no valid one, and refresh the one it wrote on each page load (web only). See [Client ID and gtag.js](identity.md#client-id-and-gtagjs).
- `sendEngagementOnHide` (`boolean`, default `true`): send the engagement time left over when the page is hidden or closed. See [Engagement time](engagement.md#engagement-time).
- `engagementEventName` (`string`, default `'page_engagement'`): name of that event. An invalid or reserved name (such as `user_engagement`) logs a warning and falls back to the default.
- `consent` (`NgGa4Consent`, default: storage granted): initial consent state. See [Consent](consent.md).
- `enhancedMeasurement` (`NgGa4EnhancedMeasurement`, default: all off): automatic `scroll`, outbound `click`, `file_download`, `view_search_results`, `form_start`, `form_submit` and `<video>` events. See [Enhanced measurement](enhanced-measurement.md).
