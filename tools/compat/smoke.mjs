// Serves a built app, loads it in Chrome with GA4 stubbed out, and fails unless
// the tracked event and the router page view both reach /mp/collect with the
// user ID and user properties, and the page logs no errors.
//
// usage: node smoke.mjs <dir with index.html>
// Chrome: CHROME_PATH, else the installed Google Chrome.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { chromium } from 'playwright-core';

const root = process.argv[2];
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' };

const server = createServer((req, res) => {
    let file = join(root, decodeURIComponent(req.url.split('?')[0]));
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html');
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

const browser = await chromium.launch(
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const page = await browser.newPage();
const errors = [];
const hits = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.route(/google-analytics\.com/, async (route) => {
    const request = route.request();
    try { hits.push({ url: request.url(), body: JSON.parse(request.postData() ?? '') }); } catch { hits.push({ url: request.url(), body: null }); }
    // sendBeacon sends credentials, so the origin must be echoed, not '*'.
    await route.fulfill({
        status: 204,
        headers: {
            'access-control-allow-origin': request.headers()['origin'] ?? '*',
            'access-control-allow-credentials': 'true',
        },
    });
});

await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.waitForFunction(() => /delivered=/.test(document.querySelector('#status')?.textContent ?? ''), null, { timeout: 20000 }).catch(() => {});
// 'sent' means sendBeacon accepted the payload, not that it reached the stub, and
// the router page view goes out in its own batch. Wait (bounded) until both
// expected events have been intercepted before closing Chrome.
const expected = ['compat_check', 'page_view'];
const seen = () => hits.flatMap((h) => h.body?.events?.map((e) => e.name) ?? []);
for (const deadline = Date.now() + 10000; Date.now() < deadline && !expected.every((n) => seen().includes(n));) {
    await page.waitForTimeout(100);
}
const version = await page.evaluate(() => document.querySelector('[ng-version]')?.getAttribute('ng-version'));
const status = (await page.textContent('#status').catch(() => null)) ?? '(app did not render)';
await browser.close();
server.close();

const collect = hits.filter((h) => h.url.includes('/mp/collect') && !h.url.includes('/debug/'));
const events = collect.flatMap((h) => h.body?.events?.map((e) => e.name) ?? []);
const problems = [];
if (status !== 'status=accepted delivered=sent') problems.push(`status: ${status}`);
for (const name of expected) {
    if (!events.includes(name)) problems.push(`no ${name} hit (got: ${events.join(', ') || 'none'})`);
}
if (!collect.every((h) => h.body?.user_id === 'compat-user')) problems.push('a hit is missing user_id');
if (!collect.every((h) => h.body?.user_properties?.plan?.value === 'compat')) problems.push('a hit is missing user_properties');
if (errors.length) problems.push(`console errors:\n  ${errors.join('\n  ')}`);

console.log(`Angular ${version ?? '?'}: ${status}; events: ${events.join(', ') || 'none'}`);
if (problems.length) {
    console.error(`Compatibility check failed:\n- ${problems.join('\n- ')}`);
    process.exit(1);
}
console.log('Compatibility check passed.');
