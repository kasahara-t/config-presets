export default {
  compilerOptions: {
    allowArbitraryExtensions: true,
    // Vite のブラウザ向けビルドが使う module と browser の条件を型解決にも加える。
    customConditions: ['module', 'browser'],
    jsx: 'react-jsx',
    // TypeScript 6 以降の DOM には、NodeList などを反復するための型も含まれる。
    lib: ['ESNext', 'DOM'],
    module: 'ESNext',
    // 拡張子を省略した import を Vite と同じように解決する。
    moduleResolution: 'Bundler',
    // 型チェックで許可する JavaScript 構文を、TypeScript が対応する最新の世代に合わせる。
    target: 'ESNext',
    // Vite が追加する import.meta.env などの型を読み込む。
    types: ['vite/client'],
  },
  extends: './base.json',
};
