import { defineConfig } from 'vitest/config';

// Merged into the config `ng test` builds. Jasmine undid every spy after each
// spec, and the specs rely on that.
export default defineConfig({
    test: {
        restoreMocks: true,
    },
});
