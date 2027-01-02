import js from '@eslint/js';
import globals from 'globals';

const shared = {
  ecmaVersion: 'latest',
  sourceType: 'module',
};

export default [
  {
    ignores: ['dist/**', 'export/**', 'site/**', 'node_modules/**', 'src/audio/samples/**'],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ...shared,
      globals: {
        ...globals.browser,
        ...globals.worker,
      },
    },
    rules: {
      // Existing sources pack several statements on one line and reuse short names.
      // Keep the linter on parse errors and undefined names until a later format pass.
      'no-unused-vars': 'off',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-constant-condition': ['error', { checkLoops: false }],
      'no-cond-assign': 'off',
      'no-sparse-arrays': 'off',
      'no-useless-escape': 'off',
      'no-control-regex': 'off',
      'no-async-promise-executor': 'off',
      'no-misleading-character-class': 'off',
      'no-useless-assignment': 'off',
      'no-func-assign': 'off',
    },
  },
  {
    files: ['src/characters/studio.js'],
    rules: { 'no-undef': 'off' }, // thumb() assigns `at` without declaring it
  },
  {
    files: ['tools/**/*.js', 'tools/**/*.mjs', '*.js', '*.mjs'],
    languageOptions: {
      ...shared,
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
    rules: {
      'no-unused-vars': 'off',
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-constant-condition': ['error', { checkLoops: false }],
      'no-cond-assign': 'off',
      'no-useless-assignment': 'off',
      'no-undef': 'off', // Playwright page.evaluate callbacks name functions that live in the page string
      'preserve-caught-error': 'off',
    },
  },
];
