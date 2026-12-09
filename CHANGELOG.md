# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.0] - 2026-12-09

### Changed

- The package is now built with Angular 22 and TypeScript 6.0 (was Angular 18
  and TypeScript 5.5). Supported Angular versions are unchanged (16–22): the
  compiled code still asks for Angular 14 at most, and the type declarations
  compile with Angular 16's TypeScript 5.1. CI now checks both against a fresh
  Angular 16 app. The type declarations ship as one bundled file
  (`types/stream-vessel-ng-ga4.d.ts`) instead of `index.d.ts` plus per-file
  declarations, and the unbundled `esm2022/` copy and its `esm2022`/`esm`
  export conditions are gone. Bundlers load the same code from `fesm2022/`,
  as before.
- Unit tests run on Vitest in headless Chromium instead of Karma and Jasmine.
- Lint runs on ESLint 10 with angular-eslint 22, configured in `eslint.config.js`.

### Documentation

- [Limitations](projects/ng-ga4/docs/limitations.md): `device.language` is sent
  as `en-US`, and GA4 accepts that form (measured, #38). Contrary to Google's
  reference, `user_agent` is not ignored when `device` is present: GA4 uses it
  to fill fields `device` leaves out, such as the device brand on desktop
  (measured, #89).

## [0.3.1] - 2026-12-08

### Changed

- Angular 21 and 22 are now supported peer versions, alongside 16–20. Before,
  `npm install` refused the package in an Angular 21 or 22 app (`ERESOLVE`)
  unless forced with `--legacy-peer-deps`. CI now installs each build into
  fresh Angular 16 and 22 apps (22 with zone.js and zoneless), builds them for
  production and checks the hits in a browser.

### Fixed

- The library no longer requires `HttpClient`. Apps that followed the README's
  setup without `provideHttpClient()` (or `HttpClientModule`) failed at startup
  with `NullInjectorError: No provider for HttpClient`. Only `transport: 'xhr'`
  uses it now. Without it, that setting logs a warning and falls back to
  `'beacon'`, and debug-mode validation goes through `fetch` instead.

## [0.3.0] - 2026-11-20

### Added

- `device.model` and `device.brand`, previously always `(not set)`. Model comes
  from Client Hints or the user agent, and Android models are sent as the raw
  token (`SM-S918B`). Brand is sent only for Apple devices. Chrome's reduced-UA
  placeholder `K` is never reported
  ([#36](https://github.com/streamvessel/ng-ga4/issues/36)).
- Every request carries the user-agent string as `user_agent`. GA4 documents it
  as ignored when `device` is present, which is every hit, so reports are
  unchanged ([#89](https://github.com/streamvessel/ng-ga4/issues/89)).
- `setUserData()` sends opt-in, SHA-256-hashed email, phone and address as
  `user_data` for Google Ads enhanced conversions, only while `adUserData` is
  granted. Cleared on sign-out or a user ID switch, and when a granted `adUserData`
  or `analyticsStorage` is withdrawn. Needs user-provided data collection turned on in GA4. See
  [User-provided data](https://github.com/streamvessel/ng-ga4/blob/master/projects/ng-ga4/docs/identity.md#user-provided-data).
  ([#23](https://github.com/streamvessel/ng-ga4/issues/23))
- In debug mode, the validation request uses
  `validation_behavior: 'ENFORCE_RECOMMENDATIONS'`; real hits are unchanged.
- `trackEvent()` checks event and parameter names against the Measurement
  Protocol's rules ([#29](https://github.com/streamvessel/ng-ga4/issues/29)).
  `/mp/collect` returns 204 for a payload it discards, so a bad name used to be
  lost without a trace. An event with an invalid or reserved name is no longer
  sent; a parameter with an invalid or reserved name is removed from the event.
  In development (or with `debug: true`) each one logs a `console.warn` naming
  the rule; production stays silent. App-stream event names, over-long string
  values and more than 25 parameters are warned about but sent unchanged.
- `setUserId(userId)` sends a top-level `user_id` on every hit, for GA4's User-ID
  reporting identity and cross-device analysis ([#18](https://github.com/streamvessel/ng-ga4/issues/18)).
  Pass `null` on sign-out. The ID is stored next to the client ID, so it survives
  reloads, and follows `analyticsStorage` consent like the client ID does.
- `setUserProperties()`, the equivalent of `gtag('set', 'user_properties', { ... })`
  ([#19](https://github.com/streamvessel/ng-ga4/issues/19)). Properties merge across
  calls, go out as `user_properties` on every hit, and are stored next to the client
  ID so they survive a reload; denying `analyticsStorage` deletes them along with it.
  Names and values GA4 would reject are dropped, with a warning in dev mode.
- `enhancedMeasurement` config: opt-in `scroll`, outbound `click`, `file_download`,
  `view_search_results`, `form_start`, `form_submit`, `video_start`, `video_progress`
  and `video_complete` events with `gtag.js`'s names and parameters
  ([#28](https://github.com/streamvessel/ng-ga4/issues/28)). Everything is off by
  default, so nothing you send changes on upgrade. Video tracking covers native
  `<video>` elements, not embedded YouTube players; `data-ng-ga4-ignore` on a video
  or its container leaves it out, for decorative background loops.
- `user_location` now carries `continent_id` and `subcontinent_id` (UN M49) next to
  `country_id`, looked up from the country the time zone resolves to. GA4's Continent
  and Subcontinent dimensions used to read `(not set)`
  ([#22](https://github.com/streamvessel/ng-ga4/issues/22)).
- Every event now carries `timestamp_micros`, the time it was tracked, and each
  request carries the earliest of its events'. GA4 used to stamp events with
  their arrival time, which is wrong for anything sent later than it happened —
  a call made while `init()` was still running, and soon batched and replayed
  events. An event older than the Measurement Protocol's 72-hour backdating
  window is dropped rather than sent, since GA4 would re-stamp it to exactly 72
  hours ago; a timestamp in the future is clamped to the send time.
  ([#21](https://github.com/streamvessel/ng-ga4/issues/21))
- Events are batched, over either transport, as `gtag.js` does. Calls made within
  `batchDelayMs` (new option, default 300 ms) of each other go out as one
  request of up to 25 events, the Measurement Protocol's limit, instead of one
  request (and CORS preflight) each. A batch is sent at once when it is full, when
  the page is hidden or torn down (`visibilitychange` → hidden, `pagehide`), and
  when the service is destroyed. Events whose request-level fields differ — a
  consent change between two calls, say — are never merged, and a batch stays
  under the 64 KiB `sendBeacon` quota. In debug mode each batch is validated as
  sent. Under `transport: 'xhr'` a batch goes through `HttpClient` like a single
  hit used to, except one sent as the page is hidden or closed, which takes the
  unload-safe beacon chain.
  ([#24](https://github.com/streamvessel/ng-ga4/issues/24))
- `flush()` on `NgGa4Service`: sends every queued event at once and resolves when
  their requests have settled and pending `chrome.storage` writes have landed.
  Calls made while `init()` is still running are included. It never rejects.
  Await it before an MV3 event handler returns or an extension popup closes. The
  batch goes out before the first `await`, so calling it without waiting works
  in an unload handler too.
  ([#26](https://github.com/streamvessel/ng-ga4/issues/26))
- `trackEvent()` and `trackPageView()` return an `NgGa4TrackResult`.
  Its `status` says synchronously what happened to the call: `'accepted'`,
  `'deferred'` (held until `init()` finishes), `'invalid'` (an event name
  GA4 would discard; see event validation), `'disabled'`, `'uninitialized'`
  or `'server'`. Its `delivered` promise resolves to `'sent'`, `'failed'`
  (a network error, or a non-2xx from something between you and GA4) or
  `'dropped'`, and never rejects. Existing call sites that ignore the return
  value are unaffected. New exported types: `NgGa4TrackResult`,
  `NgGa4TrackStatus`, `NgGa4Delivery`.
  ([#26](https://github.com/streamvessel/ng-ga4/issues/26))
- Offline outbox. A request that cannot reach GA4 at all (the browser reports
  itself offline, or a DNS failure or connection reset) is saved whole to
  `chrome.storage.local` in an extension, `localStorage` on the web. It is
  replayed on the next `init()`, when the browser fires `online`, and after the
  next request that does get through, merged back into full batches. A replay
  keeps the request's original client ID, user ID, user properties, consent and
  event times. Only network failures are retried. GA4
  answers 2xx to anything it receives, so a non-2xx (a proxy or blocker) is
  not retried. A replay sends one batch first and the rest only if it gets
  through. The outbox holds at most 500 events and about 1 MB, and evicts the
  oldest first, also to make room when `localStorage` is full. Contexts sharing
  it (an extension's popup and service worker, a site's tabs) take turns under
  the `ng-ga4:outbox` Web Lock, so a stored request is replayed once and one
  context's drain never overwrites a request another has just stored.
  Events older than the 72-hour backdating window are dropped. Hashed
  `user_data` is never stored; a replayed request goes without it. With
  `analyticsStorage` denied nothing is stored, and withdrawing it deletes the
  outbox along with the client ID. Such calls now resolve `delivered` to the new
  `'stored'` outcome.
  ([#25](https://github.com/streamvessel/ng-ga4/issues/25))

### Changed

- A caller-supplied `app_version` in `trackEvent()` params now replaces the
  configured `appVersion` instead of being silently overwritten. Every library
  default (`engagement_time_msec`, `session_id`, `session_number`, `app_version`)
  now follows the same rule: defaults first, caller wins
  ([#31](https://github.com/streamvessel/ng-ga4/issues/31)). A param passed as
  `undefined` keeps the default instead of removing it from the event.
- `engagementEventName` is validated against the same, fuller reserved-name
  list, and its warning now says which rule the name broke.
- The README is now a short overview: the pitch, features, what you give up,
  install, the required options, one usage example and the API table. The
  reference material moved to topic docs under
  [`projects/ng-ga4/docs/`](https://github.com/streamvessel/ng-ga4/tree/master/projects/ng-ga4/docs),
  which the README links by absolute GitHub URL ([#84](https://github.com/streamvessel/ng-ga4/issues/84)).
  The text is the same; the docs only gained a note on which version they describe,
  section headings for the required and optional options, and links between files.
  `LIMITATIONS.md` is now `docs/limitations.md`, and like the other topic docs it
  is no longer included in the npm package. A short `LIMITATIONS.md` stays at the
  old path and points to the new one, so the link in the READMEs already published
  for 0.2.x keeps working.

### Fixed

- A `_ga` cookie this library wrote (`writeGaCookie`, or `clientIdSource: 'cookie'`) is
  now rewritten with the same client ID on each page load, so its two-year expiry
  counts from the user's last visit, as gtag.js's does. Before, it lapsed two years
  after it was first written, however active the user was. A `_ga` adopted from
  gtag.js is still never written back ([#40](https://github.com/streamvessel/ng-ga4/issues/40)).
- An extension's service worker and a popup that start together with no client
  ID stored no longer each create their own: `NgGa4Service` and
  `seedNgGa4ClientId()` now share a Web Lock around creating it. Falls back to
  the old behaviour without Web Locks or after a 3-second wait. Measured on
  Chromium 153 under Linux with `tools/lock-probe`.
  ([#51](https://github.com/streamvessel/ng-ga4/issues/51))
- `measurement_id` and `api_secret` are URL-encoded in the collect URL, so a
  secret containing `&`, `#`, `+` or similar no longer corrupts the request.
- `measurementId` is uppercased before sending, so `g-abc123` is sent as
  `G-ABC123`, the form GA4 shows in Admin → Data Streams.
- In dev mode (and whenever `debug` is on), `init()` logs a warning when the
  uppercased `measurementId` does not look like `G-` followed by letters and
  digits, or when `apiSecret` is empty. GA4 answers both with a normal 2xx and
  records nothing. Hits are still sent.
- Visitors in 13 time zones sent no `user_location`, so GA4 showed their country as
  `(not set)`. Chrome reports these zones under older names than the ones the
  library knew, such as `America/Godthab` for Greenland and `America/Indianapolis`,
  plus Chile's new `America/Coyhaique`.
- Page views now default `page_title` to `document.title` when no title is passed,
  as `gtag.js` does, instead of leaving it unset — every automatic router page view
  used to show up as `(not set)` in GA4's Pages and screens report. The router
  page view is sent one microtask after `NavigationEnd`, so it picks up the title
  the router's `TitleStrategy` sets for the new route rather than the previous one.
- Chromium on an Android tablet reported `device.category` as `desktop`, while
  Firefox reported `tablet`. Android with `userAgentData.mobile` false is now
  `tablet`, as the user-agent parser already said
  ([#37](https://github.com/streamvessel/ng-ga4/issues/37)).

## [0.2.2] - 2026-10-27

### Fixed

- With `siteUrl` set, the hide-time engagement event no longer sends
  `window.location.href` as `page_location` before the first page view. That
  address skipped whatever the app strips from the paths it reports (a query with
  customer data, for one); the event now goes without `page_location` until a page
  view has been reported.

## [0.2.1] - 2026-10-25

### Fixed

- The README's link to LIMITATIONS.md works on npm. npm resolved it against the repo
  root, where the file isn't; the package now declares `repository.directory`.
- The README's configuration options are a list instead of a table that needed
  scrolling sideways.
- The README says in plain words what you give up without `gtag.js`.

## [0.2.0] - 2026-10-25

### Added

- `seedNgGa4ClientId()` and `flushStorage()`, for Manifest V3 service-worker
  teardown. Call `seedNgGa4ClientId()` from `chrome.runtime.onInstalled` at
  worker top level — for every reason, not just `'install'` — to write the
  client ID once at install time; no context then ever reaches the mint path,
  which is the only complete fix for the duplicate identity described in
  [#32](https://github.com/streamvessel/ng-ga4/issues/32). A worker torn down
  between minting an ID and persisting it makes the next wake mint a second one,
  and awaiting the write cannot prevent that, since it makes our code wait
  rather than Chrome. `flushStorage()` resolves once pending `chrome.storage`
  writes have landed, to be awaited before an MV3 event handler returns; it
  covers storage only, not event delivery
  ([#26](https://github.com/streamvessel/ng-ga4/issues/26)), and resolves
  immediately on the web, where writes are synchronous. Neither survives forced
  termination — a browser quit or extension reload can still drop an in-flight
  write, and clearing extension storage reopens the mint path since
  `onInstalled` does not re-fire.
  ([#32](https://github.com/streamvessel/ng-ga4/issues/32))
- Consent Mode. `setConsent()` and `setEnabled()` on `NgGa4Service`, plus an
  optional `consent` config field supplying the initial state. `adUserData` and
  `adPersonalization` are sent as the Measurement Protocol's `consent` object;
  `analyticsStorage` is **not** an MP field and instead gates local persistence —
  denying it stops every write to `localStorage`, `chrome.storage` and `_ga`, and
  deletes what is already stored, while collection continues with an in-memory
  client ID. Deletion also runs when the library boots already denied, so a
  returning visitor's prior identifier is removed rather than surviving
  indefinitely; it is skipped for `_ga` under `clientIdSource: 'storage'`, which
  never touches the cookie, and is durable only where `gtag.js` is not
  co-installed, since gtag rewrites it. Re-granting re-persists the same client
  ID and session state rather than minting a new identity. `enabled` is now the
  *initial* value of a runtime flag: `setEnabled(true)` runs the initialisation
  that `enabled: false` skipped, so a consent-banner app creates no identifier
  until the user accepts, and events fired before that are dropped rather than
  queued. `setEnabled(false)` also stops the engagement flush on tab hide, and
  engagement time no longer accrues while disabled. `init()` is memoised so
  awaiting it after `setEnabled(true)` waits for the real initialisation, and a
  rejected init is not cached, so a transient storage failure can be retried.
  Defaults are unchanged — omitting `consent` means `analyticsStorage: 'granted'`
  with no `consent` key on the wire, so upgrading alters nothing until you opt
  in. Any invalid consent value is treated as denied. This library does not
  persist consent state; call `setConsent()` on each boot from your own store.
  ([#20](https://github.com/streamvessel/ng-ga4/issues/20))
- `clientIdSource` option, default `'auto'`, to interoperate with gtag.js's
  `_ga` cookie. Previously this library always kept its client ID in
  origin-scoped `localStorage`, so a site running both gtag.js and this
  library counted one human as two users, and `www.`/`app.` subdomains
  diverged where gtag's cookie never did. `'auto'` reads `_ga` when it is
  present and well-formed — the client-ID portion bounded to 64 characters
  of `[A-Za-z0-9._-]`, so a cookie planted by an attacker on a sibling
  subdomain cannot pin every visitor to one ID or inject an oversized value
  into every request — and uses it live, without copying it into
  `localStorage`: `_ga` stays the only durable store for an adopted ID, so
  deleting it resets identity, the same way gtag.js itself mints a fresh
  client ID once `_ga` disappears. On a site running both gtag.js and this
  library, every returning ng-ga4 user is re-identified once as a result,
  merging onto the gtag identity — a real, one-time shift in your user
  counts, worth timing deliberately; removing gtag.js later flips that same
  user back to their pre-adoption identity, once, since the adopted
  identity only ever lived in gtag's cookie. Because reading a cookie
  already on the device is itself a consent-relevant act, not only writing
  one, this happens by default; set `clientIdSource: 'storage'` to stop
  this library from reading `_ga` at all — and since adoption never
  touches `localStorage`, switching to `'storage'` is a true undo, not an
  approximation of one. `clientIdSource: 'cookie'` goes further still: `_ga` is
  authoritative, and a missing cookie is minted rather than adopting
  whatever ID is already stored, re-identifying that user once more. An
  unrecognised `clientIdSource` value now logs a warning and falls back to
  `'auto'` rather than failing silently. Extensions are unaffected — there
  is no `_ga` cookie on a `chrome-extension://` origin.
  ([#13](https://github.com/streamvessel/ng-ga4/issues/13))
- `writeGaCookie` option (default `false`, implied by `clientIdSource:
  'cookie'`) to write `_ga` when it is absent or unreadable. Only the
  envelope — cookie name, registrable domain, gtag's two-year expiry — is
  gtag's format: an existing stored ID is written as-is rather than
  replaced, and only a newly minted ID uses gtag's numeric shape, which
  also gives your own subdomains a shared identity with no gtag.js involved
  at all. The cookie gets `SameSite=Lax`, plus `Secure` on HTTPS, by
  default. It also accepts an `NgGa4CookieOptions` object (`domain`,
  `flags`, `maxAgeSeconds`) in place of `true`: setting `domain` explicitly
  skips the registrable-domain discovery step entirely, so no probe cookie
  is written and a site whose probes would be blocked still gets a
  correctly-scoped cookie. When discovery does run and every candidate
  domain is refused, nothing is written, rather than falling back to a
  host-only cookie that would diverge per subdomain and could collide in
  the jar with a correctly-scoped one. An ID adopted from `_ga` is never
  written back out under this option, in any configuration — doing so would
  resurrect an identifier a user, or their consent tool, had deleted.
  ([#13](https://github.com/streamvessel/ng-ga4/issues/13))
- `LIMITATIONS.md`, shipped with the package, documenting what a GA4 property
  fed only by this library cannot report: traffic attribution, New users,
  engaged sessions, demographics, city and region. Each claim is labelled
  **measured**, **derived**, **inferred** or **documented**, because they are
  not all the same kind of claim — the first three come from three readings of
  an untagged scratch property over 54 hours, the last from Google's own
  documentation. Summarised in both READMEs, since the point is to be visible
  before adoption rather than after an empty report.
  ([#33](https://github.com/streamvessel/ng-ga4/issues/33))
- `sendEngagementOnHide` option, default `true`: sends an event when the page
  hides, carrying the engagement time accrued since the last hit, so a
  single-page visit no longer reports ~0 ms of engagement however long the
  user stayed. Set `false` to opt out.
  ([#15](https://github.com/streamvessel/ng-ga4/issues/15))
- `engagementEventName` option, default `'page_engagement'`, to rename that
  event. Can't be `user_engagement` — the Measurement Protocol reserves it —
  so it appears as an ordinary custom event in Events reports. An invalid or
  reserved name falls back to the default with a console warning.
  ([#15](https://github.com/streamvessel/ng-ga4/issues/15))

### Fixed

- Focus inside a child frame (`iframe`, `frame`, `object`, `embed`,
  `fencedframe`, including one inside a shadow root) no longer counts as
  engagement. A stretch reopened while a frame held focus (switching back to the
  tab, for one) ran on after the user left the app from that frame, until the
  page was next hidden; clicking into a frame already stopped the clock.
- The engagement event is sent only when the page is hidden, no longer on a
  `visibilitychange` that leaves it visible but disengaged.
- `chrome.storage` writes are serialised instead of issued and abandoned.
  `saveSessionNumber`, `saveSessionState`, `repersistIdentity` and
  `clearPersistedIdentity` each fired a write with only a `.catch()` attached and
  nothing ordering them against each other. Consent Mode made that sharper:
  denying `analyticsStorage` issues a delete while an earlier write may still be
  in flight, and across two different storage areas Chrome documents no ordering
  guarantee at all — so a write could land after the withdrawal and resurrect the
  identifier. Every write and delete now runs behind the previous one, and a
  failed write no longer prevents the next from being attempted.
  ([#32](https://github.com/streamvessel/ng-ga4/issues/32))
- Debug mode records events again. `debug: true` sent every hit to the Measurement
  Protocol validation endpoint, which never records anything, so the
  `debug: !environment.production` pattern the README recommended collected no data
  at all and showed nothing in DebugView. Debug mode now tags each event with
  `debug_mode` and sends the real hit to production, so events appear in DebugView
  *and* in reports. ([#9](https://github.com/streamvessel/ng-ga4/issues/9))
- The library no longer crashes server-side rendering. `init()` runs as an
  `APP_INITIALIZER` and reached for `localStorage`, `crypto`, `window` and `screen`
  with no platform guard, throwing during bootstrap under Angular Universal and
  `ng build --prerender`. It is now inert on the server.
  ([#10](https://github.com/streamvessel/ng-ga4/issues/10))
- `device` fields are populated on browsers without User-Agent Client Hints. Safari
  and Firefox do not implement `navigator.userAgentData`, so their traffic reported no
  browser, operating system or device category, leaving those GA4 dimensions
  `(not set)`. A dependency-free user-agent parser now fills any field Client Hints
  did not supply. ([#11](https://github.com/streamvessel/ng-ga4/issues/11))
- `engagement_time_msec` reflects real engaged time instead of a constant
  `100` on every hit, so **average engagement time** is no longer wrong.
  It does **not** fix engaged sessions, engagement rate or bounce rate: on a
  Measurement-Protocol-only property a custom event carrying
  `engagement_time_msec` raised average engagement time while engaged sessions
  stayed at zero — measured three times over 54 hours, past GA4's full
  processing window, with identical results. See "Engagement time" in
  the README and
  [#43](https://github.com/streamvessel/ng-ga4/issues/43).
  ([#14](https://github.com/streamvessel/ng-ga4/issues/14))
- A visit that fires only the initial `page_view` no longer reports ~0 ms of
  engagement however long the user stayed; the trailing time is now flushed on
  hide (see the `sendEngagementOnHide` and `engagementEventName` options above).
  ([#15](https://github.com/streamvessel/ng-ga4/issues/15))
- Two tabs no longer disagree about the session forever. Session state used
  to be cached in memory at `init()`, so once one tab rolled to a new
  session, every other open tab kept sending the dead one indefinitely. Every
  hit now re-reads persisted session state first and adopts anything newer
  (see "Sessions across tabs" in the README).
  ([#16](https://github.com/streamvessel/ng-ga4/issues/16))

### Changed

- **Breaking for subclasses:** `NgGa4Service`'s constructor now takes
  `(HttpClient, Router, NgZone, NgGa4Config, PLATFORM_ID)`. A class that extends
  the service must pass the two new arguments to `super()`.
- The README is rewritten shorter and plainer, and now lists the `appVersion`
  and `transport` options.
- The peer dependency ranges admit Angular 20.
- Debug mode sends the real hit over the configured transport instead of always
  forcing XHR, so debug traffic exercises the same delivery path as production.
- Validation responses are reported with `console.warn` only when
  `validationMessages` is non-empty. Previously every response was logged with
  `console.log`, which made a clean payload and a rejected one look alike.
- The `sendEngagementOnHide` event always goes out over the unload-safe
  transport chain (`navigator.sendBeacon`, `fetch(keepalive)`, then XHR)
  regardless of the configured `transport`, since an in-flight XHR is aborted
  on unload. A consumer on `transport: 'xhr'` will find this one event class
  bypassing their `HttpClient` interceptors.

## [0.1.0] - 2026-07-28

### Added

- Initial public release. Extracted from the Stream Vessel frontend, where the
  library has been in production use.
- GA4 Measurement Protocol client with no gtag.js dependency (CSP-compatible).
- Automatic page-view tracking via the Angular Router.
- Session management with a 30-minute inactivity timeout and persistent client ID.
- Chrome extension (MV3) support: `chrome.storage.local` for identity,
  `chrome.storage.session` for session state, with `localStorage` fallback.
- `beacon` and `xhr` transports; debug mode against the GA4 validation endpoint.
- NgModule (`NgGa4Module.forRoot`) and standalone (`provideNgGa4`) APIs.

[Unreleased]: https://github.com/streamvessel/ng-ga4/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/streamvessel/ng-ga4/releases/tag/v0.4.0
[0.3.1]: https://github.com/streamvessel/ng-ga4/releases/tag/v0.3.1
[0.3.0]: https://github.com/streamvessel/ng-ga4/releases/tag/v0.3.0
[0.2.2]: https://github.com/streamvessel/ng-ga4/releases/tag/v0.2.2
[0.2.1]: https://github.com/streamvessel/ng-ga4/releases/tag/v0.2.1
[0.2.0]: https://github.com/streamvessel/ng-ga4/releases/tag/v0.2.0
[0.1.0]: https://github.com/streamvessel/ng-ga4/releases/tag/v0.1.0
