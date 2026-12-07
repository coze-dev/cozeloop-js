// export { defineConfig } from 'oxlint';
// export type { OxlintConfig } from 'oxlint';

import { defineConfig as _defineConfig, type OxlintConfig } from 'oxlint';

// export { defineConfig } from 'oxlint';
export type { OxlintConfig } from 'oxlint';

export function defineConfig(config: OxlintConfig) {
  return _defineConfig(config);
}
