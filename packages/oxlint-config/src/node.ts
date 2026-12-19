import type { OxlintConfig } from 'oxlint';

import base from './base.js';

export default {
  env: { node: true },
  extends: [base],
  plugins: ['node'],
} satisfies OxlintConfig;
