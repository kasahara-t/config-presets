import type { OxlintConfig } from 'oxlint';
import base from './base.js';

export default {
  extends: [base],
  plugins: ['react'],
  rules: {
    // 無名で export default する場合も、名前付きコンポーネントと書式を揃える。
    'react/function-component-definition': [
      'error',
      {
        namedComponents: 'arrow-function',
        unnamedComponents: 'arrow-function',
      },
    ],
    'react/rules-of-hooks': 'error',
  },
} satisfies OxlintConfig;
