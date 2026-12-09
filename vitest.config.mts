import { defineConfig } from 'vitest/config';

// Merged into the config `ng test` builds. Both settings keep the Jasmine
// behaviour the specs were written against: spies are undone after each test,
// and fake timers mock what jasmine.clock() did (timers and Date) but not
// performance.now() or microtasks.
export default defineConfig({
    test: {
        restoreMocks: true,
        fakeTimers: {
            toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'],
        },
    },
});
