export default {
  compilerOptions: {
    allowImportingTsExtensions: true,
    erasableSyntaxOnly: true,
    // オプション項目では、キーの省略と明示的な undefined を区別する。
    exactOptionalPropertyTypes: true,
    isolatedModules: true,
    moduleDetection: 'force',
    noEmit: true,
    noFallthroughCasesInSwitch: true,
    // 未登録のキーや配列の範囲外を読み出す場合にも、値がないときの処理を求める。
    noUncheckedIndexedAccess: true,
    noUncheckedSideEffectImports: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
    skipLibCheck: true,
    strict: true,
    verbatimModuleSyntax: true,
  },
};
