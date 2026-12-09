// Fails if the installed library's partial declarations (ɵɵngDeclare*) ask for a
// newer Angular than the app's. Angular's linker would reject those at build
// time; this names the declaration instead.
//
// usage: node check-min-version.mjs <angular-major>   (run in the app directory)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const major = Number(process.argv[2]);
const fesm = join('node_modules', '@stream-vessel', 'ng-ga4', 'fesm2022');
const found = readdirSync(fesm)
    .filter((f) => f.endsWith('.mjs'))
    .flatMap((f) => [...readFileSync(join(fesm, f), 'utf8').matchAll(/(ɵɵngDeclare\w+)\((?:\{\s*minVersion:\s*"(\d+))?/g)])
    .map(([, fn, min]) => ({ fn, min: min === undefined ? undefined : Number(min) }));

// A call whose minVersion can't be read could hide a too-new one.
const unreadable = found.filter((d) => d.min === undefined);
for (const d of unreadable) console.error(`${d.fn}: no minVersion found; has the output format changed?`);
if (found.length === 0) console.error(`No ɵɵngDeclare* calls found in ${fesm}; has the output format changed?`);
if (found.length === 0 || unreadable.length) process.exit(1);

const tooNew = found.filter((d) => d.min > major);
for (const d of tooNew) console.error(`${d.fn} needs Angular ${d.min}, app is on ${major}`);
if (tooNew.length) process.exit(1);
console.log(`${found.length} declarations, highest minVersion ${Math.max(...found.map((d) => d.min))} (app: ${major})`);
