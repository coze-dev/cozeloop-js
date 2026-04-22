import { defineConfig } from 'oxlint';

export default defineConfig({
  extends: [],
  env: {
    builtin: true,
    commonjs: true,
  },
  plugins: ['node', 'typescript', 'unicorn', 'import'],
});
