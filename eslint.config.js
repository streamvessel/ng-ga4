// @ts-check
const { defineConfig } = require('eslint/config');
const angular = require('angular-eslint');

module.exports = defineConfig({
    files: ['**/*.ts'],
    extends: [angular.configs.tsRecommended],
});
