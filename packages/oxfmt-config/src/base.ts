import type { OxfmtConfig } from 'oxfmt';

export default {
  jsdoc: true,
  semi: true,
  singleQuote: true,
  sortImports: true,
  // 用途別に並べた scripts の順番を保つ。
  sortPackageJson: false,
} satisfies OxfmtConfig;
