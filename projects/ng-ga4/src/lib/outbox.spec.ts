import { OUTBOX_MAX_EVENTS, parseOutbox, pruneOutbox, OutboxBody } from './outbox';

const NOW = 1700000000000;
const HOUR = 60 * 60 * 1000;

function body(names: string[], ageMs: number[], clientId = 'c1'): OutboxBody {
    const events = names.map((name, i) => ({ name, timestamp_micros: (NOW - ageMs[i]) * 1000 }));
    return { client_id: clientId, events };
}

describe('outbox', () => {
    describe('parseOutbox', () => {
        it('accepts an array of request bodies, or its JSON', () => {
            const stored = [body(['a'], [0])];
            expect(parseOutbox(stored)).toStrictEqual(stored);
            expect(parseOutbox(JSON.stringify(stored))).toStrictEqual(stored);
        });

        it('returns nothing for missing, malformed or foreign values', () => {
            for (const raw of [undefined, null, '', '{', '{}', 42, { events: [] }]) {
                expect(parseOutbox(raw)).toStrictEqual([]);
            }
        });

        it('skips entries that are not complete request bodies', () => {
            const good = body(['a'], [0]);
            const raw = [good, null, { client_id: 1, events: [] }, { client_id: 'c', events: [{ name: 'x' }] }, { client_id: 'c' }];
            expect(parseOutbox(raw)).toStrictEqual([good]);
        });
    });

    describe('pruneOutbox', () => {
        it('keeps events inside 72 hours and drops older ones', () => {
            const pruned = pruneOutbox([body(['old', 'fresh'], [73 * HOUR, HOUR])], NOW);

            expect(pruned[0].events.map(e => e.name)).toStrictEqual(['fresh']);
        });

        it('drops a body left with no events', () => {
            expect(pruneOutbox([body(['old'], [80 * HOUR]), body(['new'], [0])], NOW).map(b => b.events[0].name))
                .toStrictEqual(['new']);
        });

        it('evicts oldest-first past the cap, splitting a body if needed', () => {
            const pruned = pruneOutbox([body(['a', 'b'], [3, 2]), body(['c', 'd'], [1, 0])], NOW, 3);

            expect(pruned.map(b => b.events.map(e => e.name))).toStrictEqual([['b'], ['c', 'd']]);
        });

        it('defaults the cap to OUTBOX_MAX_EVENTS', () => {
            const many = Array.from({ length: OUTBOX_MAX_EVENTS + 10 }, (_, i) => body([`e${i}`], [0]));

            const pruned = pruneOutbox(many, NOW);

            expect(pruned.length).toBe(OUTBOX_MAX_EVENTS);
            expect(pruned[0].events[0].name).toBe('e10');
        });

        it('evicts whole requests oldest-first past the character cap', () => {
            const big = (name: string) => ({ ...body([name], [0]), padding: 'x'.repeat(400) });
            const pruned = pruneOutbox([big('a'), big('b'), big('c')], NOW, 500, 1000);

            expect(pruned.map(b => b.events[0].name)).toStrictEqual(['b', 'c']);
        });

        it('keeps the newest request even when it alone is over the character cap', () => {
            const huge = { ...body(['only'], [0]), padding: 'x'.repeat(2000) };

            expect(pruneOutbox([huge], NOW, 500, 1000)).toStrictEqual([huge]);
        });

        it('returns an untouched body as the same object', () => {
            const kept = body(['a'], [0]);
            expect(pruneOutbox([kept], NOW)[0]).toBe(kept);
        });
    });
});
