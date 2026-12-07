import { defineConfig } from '@loop-infra/oxlint-config';

export default defineConfig({
  rules: {
    'eslint/max-params': ['warn', { max: 4 }],
  },
});
