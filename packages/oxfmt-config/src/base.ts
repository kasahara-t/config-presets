import type { OxfmtConfig } from 'oxfmt';

export default {
  semi: true,
  singleQuote: true,
  // 用途別に並べた scripts の順番を保つ。
  sortPackageJson: false,
} satisfies OxfmtConfig;
