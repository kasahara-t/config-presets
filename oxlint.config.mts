import base from '@kasahara-t/oxlint-config';

export default {
  ...base,
  env: { node: true },
  jsPlugins: ['./packages/oxlint-config/src/plugin.ts'],
  overrides: [
    {
      files: ['oxfmt.config.mts', 'oxlint.config.mts', 'packages/*/src/*.ts'],
      rules: { 'import/no-default-export': 'off' },
    },
  ],
  rules: { ...base.rules, '@kasahara-t/literal-const-case': 'error' },
};
