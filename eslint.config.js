// @ts-check
const { defineConfig, globalIgnores } = require('eslint/config');
const angular = require('angular-eslint');

module.exports = defineConfig([
    globalIgnores(['dist/', 'coverage/', '.angular/']),
    {
        files: ['**/*.ts'],
        extends: [angular.configs.tsRecommended],
    },
]);
