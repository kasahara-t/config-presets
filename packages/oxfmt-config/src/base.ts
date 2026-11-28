import type { OxfmtConfig } from 'oxfmt';

export default {
  semi: true,
  singleQuote: true,
  // scripts を用途別に並べた順番を保つ。
  sortPackageJson: false,
} satisfies OxfmtConfig;
