import type { OxlintConfig } from 'oxlint';

import base from './base.js';

export default {
  env: { browser: true },
  extends: [base],
  plugins: ['react', 'jsx-a11y', 'react-perf'],
  rules: {
    'no-alert': 'error',
    'react/button-has-type': 'error',
    // 無名で export default する場合も、名前付きコンポーネントと書式を揃える。
    'react/function-component-definition': [
      'error',
      {
        namedComponents: 'arrow-function',
        unnamedComponents: 'arrow-function',
      },
    ],
    'react/invariant': 'error',
    'react/no-danger': 'error',
    'react/no-multi-comp': 'error',
    'react/no-unknown-property': 'error',
    'react/only-export-components': 'error',
    'react/prefer-function-component': 'error',
    // 自動 JSX 変換は JSX ランタイムへのインポートを生成する。
    'react/react-in-jsx-scope': 'off',
    'react/rule-suppression': 'error',
    'react/rules-of-hooks': 'error',
    'react/syntax': 'error',
    'react/todo': 'error',
    'react/unsupported-syntax': 'error',
  },
} satisfies OxlintConfig;
