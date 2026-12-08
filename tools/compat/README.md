# Angular compatibility check

Installs the built library into a fresh Angular app, the way a user would, and
checks it works there. CI runs it on every pull request against the oldest and
newest supported Angular majors (`compat` job in `.github/workflows/ci.yml`).

For one Angular major, `run.sh`:

1. Scaffolds a new app with that major's CLI (`npx @angular/cli@<major> new`).
2. Installs the packed library with a plain `npm install`, so a peer range that
   leaves out that major fails here, as it would for a user.
3. Boots the app with `provideNgGa4()` the way the README shows (no
   `provideHttpClient()`), plus `compat-root.ts`, which sets a user ID and user
   properties and tracks one event.
4. Checks the library's compiled declarations (`ɵɵngDeclare*`) ask for no
   newer Angular than the app's (`check-min-version.mjs`), and type-checks the
   app with `skipLibCheck` off, so the library's `.d.ts` files must compile
   with the app's TypeScript (5.1 for Angular 16). The library itself is built
   with a newer Angular and TypeScript.
5. Runs a production build.
6. Runs `smoke.mjs`: serves the build, opens it in Chrome with GA4's endpoint
   stubbed, and fails unless the event and the router page view both reach
   `/mp/collect` with the user ID and user properties, the event reports
   `accepted` and then `sent`, and the page logs no errors.

## Running it locally

```bash
pnpm run build
(cd dist/ng-ga4 && npm pack --pack-destination /tmp/ng-ga4-pkg)
npm ci --prefix tools/compat
tools/compat/run.sh 16 zone /tmp/ng-ga4-pkg/stream-vessel-ng-ga4-*.tgz
tools/compat/run.sh 22 zoneless /tmp/ng-ga4-pkg/stream-vessel-ng-ga4-*.tgz
```

It uses the installed Google Chrome, or the browser at `CHROME_PATH`. The
Angular CLI sets its own Node requirement: Angular 22 needs Node 22.22.3 or
newer. `zoneless` is only available from Angular 20.
