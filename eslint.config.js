// @ts-check
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = tseslint.config({
    files: ['**/*.ts'],
    languageOptions: {
        parserOptions: {
            project: ['projects/ng-ga4/tsconfig.lib.json', 'projects/ng-ga4/tsconfig.spec.json'],
        },
    },
    extends: [...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
        // NgGa4Service's constructor parameters are public API (apps can
        // construct or extend the service), so moving them to inject() is a
        // library change of its own, not part of a lint upgrade.
        '@angular-eslint/prefer-inject': 'off',
    },
});
