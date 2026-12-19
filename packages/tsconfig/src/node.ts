export default {
  compilerOptions: {
    // 標準ライブラリの型を最新の ECMAScript に絞り、DOM API の誤用を検出する。
    lib: ['ESNext'],
    // Node.js の ESM に合わせて、相対インポートに拡張子を求める。
    module: 'NodeNext',
    types: ['node'],
  },
  extends: './base.json',
};
