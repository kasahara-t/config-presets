export default {
  extends: './base.json',
  compilerOptions: {
    allowArbitraryExtensions: true,
    jsx: 'react-jsx',
    lib: ['ES2023', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    // 拡張子を省略した import を Vite と同じように解決する。
    moduleResolution: 'Bundler',
    target: 'ES2023',
    // import.meta.env など、Vite が追加する型を読み込む。
    types: ['vite/client'],
  },
};
