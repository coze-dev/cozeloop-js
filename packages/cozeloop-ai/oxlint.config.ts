import { defineConfig } from '@loop-infra/oxlint-config';

export default defineConfig({
  extends: [],
  plugins: ['typescript', 'unicorn', 'oxc', 'jsdoc', 'node', 'promise'],
  categories: {
    correctness: 'error',
    perf: 'error',
  },
  rules: {
    'no-unused-vars': 'warn',
    'no-unused-expressions': 'warn',
    'no-await-in-loop': 'allow',
  },
});
