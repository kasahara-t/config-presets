import type { OxlintConfig } from 'oxlint';

import base from './base.js';

export default {
  extends: [base],
  plugins: ['vitest'],
  rules: {
    // Vitest の API を明示的に import する書き方に揃える。
    'vitest/no-importing-vitest-globals': 'off',
  },
} satisfies OxlintConfig;
