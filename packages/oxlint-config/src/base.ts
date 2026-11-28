import type { OxlintConfig } from 'oxlint';

export default {
  plugins: ['typescript', 'oxc'],
  rules: {
    // 関数の実装と、変数に付ける型注釈を同じ宣言に書けるようにする。
    'func-style': ['error', 'expression'],
    'prefer-arrow-callback': 'error',
    'prefer-const': 'error',
    'no-var': 'error',
    'no-nested-ternary': 'error',
  },
} satisfies OxlintConfig;
