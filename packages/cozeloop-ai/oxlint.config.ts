import { defineConfig } from '@loop-infra/oxlint-config';

export default defineConfig({
  extends: [],
  plugins: ['typescript', 'unicorn', 'oxc', 'jsdoc', 'node', 'promise'],
  categories: {
    correctness: 'error',
    perf: 'error',
  },
  rules: {
    'eslint/no-unused-vars': 'warn',
    'eslint/no-unused-expressions': 'warn',
    'eslint/no-await-in-loop': 'allow',
  },
  overrides: [
    {
      files: ['*.{ts,tsx,mts,cts}'],
      rules: {
        'typescript/no-explicit-any': 'error',
        'eslint/no-array-constructor': 'error',
        'typescript/prefer-for-of': 'warn',
        'typescript/prefer-literal-enum-member': 'error',
        'typescript/no-duplicate-enum-values': 'error',
        'typescript/adjacent-overload-signatures': 'error',
        'typescript/unified-signatures': 'error',
        'typescript/no-this-alias': 'error',
        'typescript/no-misused-new': 'error',
        'typescript/consistent-type-assertions': [
          'error',
          {
            assertionStyle: 'as',
            objectLiteralTypeAssertions: 'never',
          },
        ],
        'typescript/no-non-null-assertion': 'error',
        'typescript/no-extra-non-null-assertion': 'error',
        'typescript/no-non-null-asserted-optional-chain': 'error',
        'typescript/no-non-null-asserted-nullish-coalescing': 'error',
        'typescript/ban-ts-comment': 'error',
        'typescript/prefer-ts-expect-error': 'error',
        'typescript/no-inferrable-types': 'error',
        'typescript/prefer-as-const': 'error',
        'typescript/consistent-type-definitions': ['error', 'interface'],
        'typescript/no-empty-interface': 'error',
        'typescript/no-unnecessary-type-constraint': 'error',
        'typescript/no-invalid-void-type': 'error',
        'typescript/no-namespace': 'error',
        'typescript/no-require-imports': 'error',
        'typescript/consistent-type-imports': [
          'error',
          {
            fixStyle: 'inline-type-imports',
          },
        ],
        'typescript/no-extraneous-class': 'error',
        'typescript/dot-notation': 'error',
        'typescript/require-await': 'error',
      },
    },
    {
      files: ['*.test.ts', '*.test.tsx'],
      rules: {
        'typescript/no-explicit-any': 'allow',
        'typescript/no-non-null-assertion': 'allow',
      },
    },
  ],
});
