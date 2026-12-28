# config-presets

config-presets は、複数の JavaScript・TypeScript プロジェクトで lint、型チェック、コード整形の設定をそろえるための npm パッケージ集です。
[MIT ライセンス](LICENSE)で公開しています。

例えば Vite + React のアプリでは、Oxlint の React 用ルールと TypeScript のブラウザ向け設定を組み合わせて使えます。
コード整形だけが必要なら、Oxfmt 用の設定を単独で使えます。

公開 npm レジストリから必要なパッケージを追加し、対応する CLI もプロジェクトに用意します。

## 目的別の目次

| やりたいこと               | 手順と設定例                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 共有設定を導入する         | [Oxlint](#oxlint)・[TypeScript](#typescript)・[Oxfmt](#oxfmt)                                                |
| React アプリを開発する     | [React の lint](#react-用の設定でルールを上書きする)・[Vite + React の型チェック](#react-アプリの型チェック) |
| Node.js でスクリプトを書く | [Node.js の lint](#nodejs-のコードを検査する)・[ESM の型チェック](#nodejs-スクリプトの型チェック)            |
| Vitest でテストを書く      | [テストに Vitest のルールを適用する](#テストに-vitest-のルールを適用する)                                    |
| 型情報を使って lint する   | [Oxlint の型解析を有効にする](#型解析を有効にする)                                                           |
| import の並び順を変える    | [型を先頭にまとめる](#型の-import-を先頭にまとめる)・[レイヤー順に並べる](#import-をレイヤー順に並べる)      |
| 共有設定を変更する         | [開発・検証・npm への公開](MAINTENANCE.md)                                                                   |

## Oxlint

```sh
pnpm add -D @kasahara-t/oxlint-config
```

JavaScript・TypeScript の共通ルールだけを使う場合は、`oxlint.config.mts` で `@kasahara-t/oxlint-config` を読み込みます。

### React 用の設定でルールを上書きする

`oxlint.config.mts` で React 用の設定を読み込みます。
次の例では、`rules` で `no-nested-ternary` を無効にしています。

```js
import react from '@kasahara-t/oxlint-config/react';

export default {
  extends: [react],
  rules: { 'no-nested-ternary': 'off' },
};
```

### Node.js のコードを検査する

`oxlint.config.mts` で Node.js 用の設定を読み込むと、共通ルールに加えて `node` プラグインを使えます。

```js
export { default } from '@kasahara-t/oxlint-config/node';
```

### テストに Vitest のルールを適用する

`oxlint.config.mts` で Vitest 用の設定を読み込みます。

```js
export { default } from '@kasahara-t/oxlint-config/vitest';
```

テストでは `import { describe, expect, it } from 'vitest'` のように API を明示的に読み込みます。

### 型解析を有効にする

[`typescript/no-unnecessary-condition` などのルール](https://oxc.rs/docs/guide/usage/linter/type-aware)を実行するには、型解析エンジンを追加して `--type-aware` を指定します。

```sh
pnpm add -D oxlint-tsgolint
pnpm exec oxlint --type-aware
```

## TypeScript

```sh
pnpm add -D @kasahara-t/tsconfig
```

`tsconfig.json` の `extends` で共有設定を選びます。
型チェックの共通設定だけを使う場合は `@kasahara-t/tsconfig/base.json` を指定します。
`include` や `paths` はプロジェクト側の `tsconfig.json` に書きます。

### React アプリの型チェック

ブラウザで動く Vite + React アプリでは、`tsconfig.json` に `vite-react.json` を指定します。

```json
{
  "extends": "@kasahara-t/tsconfig/vite-react.json",
  "include": ["src"]
}
```

### Node.js スクリプトの型チェック

Node.js の ESM スクリプトには、`tsconfig.json` で `node.json` を指定します。
この例では `package.json` に `"type": "module"` を指定し、開発依存に `@types/node` を追加しています。

```json
{
  "extends": "@kasahara-t/tsconfig/node.json",
  "include": ["scripts/**/*.ts"]
}
```

## Oxfmt

```sh
pnpm add -D @kasahara-t/oxfmt-config
```

`oxfmt.config.mts` で共通設定を読み込むと、Oxfmt はシングルクォートとセミコロンを使い、`package.json` のキー順を維持します。
JSDoc の整形と import の並べ替えも有効になります。

### 型の import を先頭にまとめる

`oxfmt.config.mts` の `sortImports.groups` で `type` を先頭に指定します。

```js
import base from '@kasahara-t/oxfmt-config';

export default {
  ...base,
  printWidth: 90,
  sortImports: {
    groups: [
      'type',
      'builtin',
      'external',
      ['internal', 'subpath'],
      ['parent', 'sibling', 'index'],
      'style',
      'unknown',
    ],
  },
};
```

### import をレイヤー順に並べる

`oxfmt.config.mts` の `sortImports` にテンプレートを指定すると、`@/domain/order` や `~/entities/user` のようなパスをレイヤーごとにまとめます。
型だけの import も参照先と同じグループに入り、グループの間には空行が入ります。

| 構成                  | レイヤー順                                                       |
| --------------------- | ---------------------------------------------------------------- |
| Onion Architecture    | `domain` → `application` → `infrastructure` → `presentation`     |
| Feature-Sliced Design | `shared` → `entities` → `features` → `widgets` → `pages` → `app` |

Onion Architecture の設定例です。

```js
import base from '@kasahara-t/oxfmt-config';
import sortImports from '@kasahara-t/oxfmt-config/sort-imports/onion';

export default { ...base, sortImports };
```

Feature-Sliced Design では、`sortImports` を `@kasahara-t/oxfmt-config/sort-imports/feature-sliced` から読み込みます。
