import fs from 'node:fs';
import nodeModule from 'node:module';
import path from 'node:path';

import preset from '@kasahara-t/oxlint-config';

const JSON_PARSE_RULE = '@kasahara-t/no-unvalidated-json-parse';
const loadManifest = nodeModule.createRequire(import.meta.url);
const jsonParseSeverity = (file: string) => {
  const { dependencies, devDependencies } = loadManifest(`./${file}`);
  const packages = { ...dependencies, ...devDependencies };
  if ('zod' in packages || 'valibot' in packages) {
    return 'error';
  }
  return 'warn';
};

const manifests = fs.globSync(['packages/*/package.json', 'scripts/package.json'], {
  cwd: import.meta.dirname,
});

export default {
  ...preset,
  env: { node: true },
  jsPlugins: ['./packages/oxlint-config/src/plugin.ts'],
  overrides: [
    ...manifests.map((file) => ({
      files: [`${path.dirname(file)}/**/*`],
      rules: { [JSON_PARSE_RULE]: jsonParseSeverity(file) },
    })),
    {
      files: ['oxfmt.config.mts', 'oxlint.config.mts', 'packages/*/src/*.ts'],
      rules: { 'import/no-default-export': 'off' },
    },
  ],
  rules: {
    ...preset.rules,
    '@kasahara-t/literal-const-case': 'error',
    [JSON_PARSE_RULE]: jsonParseSeverity('package.json'),
  },
};
