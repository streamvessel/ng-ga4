// Fails if the installed library's partial declarations (ɵɵngDeclare*) ask for a
// newer Angular than the app's. Angular's linker would reject those at build
// time; this names the declaration instead.
//
// usage: node check-min-version.mjs <angular-major>   (run in the app directory)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const major = Number(process.argv[2]);
const fesm = join('node_modules', '@stream-vessel', 'ng-ga4', 'fesm2022');
const files = readdirSync(fesm).filter((f) => f.endsWith('.mjs'));
const sources = files.map((f) => readFileSync(join(fesm, f), 'utf8'));
const calls = sources.reduce((n, src) => n + (src.match(/ɵɵngDeclare\w+\(/g) ?? []).length, 0);
const found = sources.flatMap((src) =>
    [...src.matchAll(/(ɵɵngDeclare\w+)\(\{\s*minVersion:\s*"(\d+)[^"]*"/g)]
        .map(([, fn, min]) => ({ fn, min: Number(min) })));

// Every call must be accounted for, or an unreadable one could hide a too-new version.
if (calls === 0 || found.length !== calls) {
    console.error(`Read minVersion from ${found.length} of ${calls} ɵɵngDeclare* calls in ${fesm}; has the output format changed?`);
    process.exit(1);
}
const tooNew = found.filter((d) => d.min > major);
for (const d of tooNew) console.error(`${d.fn} needs Angular ${d.min}, app is on ${major}`);
if (tooNew.length) process.exit(1);
console.log(`${found.length} declarations, highest minVersion ${Math.max(...found.map((d) => d.min))} (app: ${major})`);
