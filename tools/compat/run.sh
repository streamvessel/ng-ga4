#!/usr/bin/env bash
# Builds a fresh Angular app of the given major, installs the packed library into
# it exactly as a user would (no --legacy-peer-deps), wires it up the way the
# README shows, runs a production build, and checks hits reach /mp/collect in a
# real browser. See README.md in this directory.
#
# usage: tools/compat/run.sh <angular-major> <zone|zoneless> <library.tgz>
set -euo pipefail

MAJOR="$1"
MODE="$2"
TARBALL="$(realpath "$3")"
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="$(mktemp -d)"
export NG_CLI_ANALYTICS=false

FLAGS=(--routing --style=css --skip-git --skip-tests --skip-install --defaults --package-manager=npm)
if [ "$MAJOR" -lt 17 ]; then
    # Standalone was opt-in before 17; SSR and zoneless flags did not exist yet.
    FLAGS+=(--standalone)
    [ "$MODE" = zone ] || { echo "Angular $MAJOR has no zoneless mode" >&2; exit 2; }
else
    FLAGS+=(--ssr=false)
    if [ "$MAJOR" -ge 20 ]; then FLAGS+=("--zoneless=$([ "$MODE" = zoneless ] && echo true || echo false)"); fi
fi

cd "$WORK"
echo "::group::ng new (Angular $MAJOR, $MODE)"
npx --yes "@angular/cli@$MAJOR" new app "${FLAGS[@]}"
echo "::endgroup::"
cd app
echo "::group::npm install"
npm install --no-audit --no-fund
# The point of the check: a plain install must accept the library's peer range.
npm install --no-audit --no-fund "$TARBALL"
echo "::endgroup::"

cp "$HERE/compat-root.ts" src/compat-root.ts
cat > src/main.ts <<'TS'
import { bootstrapApplication } from '@angular/platform-browser';
import { provideNgGa4 } from '@stream-vessel/ng-ga4';
import { appConfig } from './app/app.config';
import { CompatRoot } from './compat-root';

// The scaffold's own providers (router, change detection) plus the library,
// set up as the README shows: no provideHttpClient().
bootstrapApplication(CompatRoot, {
    providers: [
        ...appConfig.providers,
        provideNgGa4({
            measurementId: 'G-COMPAT0000',
            apiSecret: 'compat-check',
            enabled: true,
            isExtension: false,
            batchDelayMs: 10,
        }),
    ],
}).catch((err) => console.error(err));
TS

# The library may be built with a newer Angular and TypeScript than the app's.
# Its compiled declarations must not ask for a newer Angular, and its .d.ts
# files must type-check with the app's TypeScript, not just be skipped.
echo "::group::library declarations"
node "$HERE/check-min-version.mjs" "$MAJOR"
cat > tsconfig.ng-ga4.json <<'JSON'
{
    "extends": "./tsconfig.json",
    "compilerOptions": { "noEmit": true, "skipLibCheck": false, "types": [] },
    "include": ["node_modules/@stream-vessel/ng-ga4/**/*.d.ts"],
    "exclude": []
}
JSON
npx tsc -p tsconfig.ng-ga4.json
echo "::endgroup::"

echo "::group::ng build"
npx ng build --configuration production
echo "::endgroup::"

DIST="dist/app"
[ -f "$DIST/browser/index.html" ] && DIST="$DIST/browser"
node "$HERE/smoke.mjs" "$WORK/app/$DIST"
