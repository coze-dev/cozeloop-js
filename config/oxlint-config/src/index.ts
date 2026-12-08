import { defineConfig as defineOxlintConfig, type OxlintConfig } from 'oxlint';
import sharedConfig from '../oxlint.config.ts';

export type { OxlintConfig } from 'oxlint';

export function defineConfig(config: OxlintConfig = {}): OxlintConfig {
  return defineOxlintConfig({
    ...config,
    extends: [sharedConfig, ...(config.extends ?? [])],
  });
}
