# config-presets

Oxlint・TypeScript・Oxfmt の共有設定を、GitHub Packages からプロジェクトごとに選んで使います。

| パッケージ                  | 設定                                                                 |
| --------------------------- | -------------------------------------------------------------------- |
| `@kasahara-t/oxlint-config` | JavaScript・TypeScript の共通設定と、React・Node.js・Vitest 用の設定 |
| `@kasahara-t/tsconfig`      | 型チェックの共通設定と、Node.js・Vite + React 用の設定               |
| `@kasahara-t/oxfmt-config`  | シングルクォート、セミコロンあり、`package.json` のキー順を維持      |

## インストール

利用側のプロジェクトに `.npmrc` を置きます。

```ini
@kasahara-t:registry=https://npm.pkg.github.com
```

GitHub Packages では public パッケージのインストールにも認証が必要です。以下のコマンドを実行し、パスワード欄に `read:packages` 権限を持つ personal access token (classic) を入力します。 [GitHub Packages の認証](https://docs.github.com/ja/packages/working-with-a-github-packages-registry/working-with-the-npm-registry#authenticating-to-github-packages)

```sh
npm login --scope=@kasahara-t --registry=https://npm.pkg.github.com --auth-type=legacy
```

必要なパッケージを選んで追加します。

```sh
pnpm add -D @kasahara-t/oxlint-config
pnpm add -D @kasahara-t/tsconfig
pnpm add -D @kasahara-t/oxfmt-config
```

各パッケージを使うプロジェクトには、対応する CLI も用意します。この workspace の検証に使うバージョンは、各パッケージの `package.json` と `pnpm-workspace.yaml` の `catalog` で確認できます。

## 利用側の設定ファイル

### Oxlint

React を使うプロジェクトの `oxlint.config.mts` に、React 用の設定を指定します。`rules` でプロジェクト独自の設定を追加できます。

```js
import react from '@kasahara-t/oxlint-config/react';

export default {
  extends: [react],
  rules: { 'no-nested-ternary': 'off' },
};
```

共通設定だけを使う場合は `@kasahara-t/oxlint-config` を読み込みます。

Node.js のコードでは、`oxlint.config.mts` で Node.js 用の設定を読み込みます。

```js
export { default } from '@kasahara-t/oxlint-config/node';
```

Vitest を使う場合は `oxlint.config.mts` で Vitest 用の設定を読み込みます。テストでは `import { describe, expect, it } from 'vitest'` のように API を明示的に読み込みます。

```js
export { default } from '@kasahara-t/oxlint-config/vitest';
```

`typescript/no-unnecessary-condition` など、型情報を使うルールも実行するには、利用側のプロジェクトで型解析エンジンを追加して `--type-aware` を指定します。 [Oxlint の型情報を使う lint](https://oxc.rs/docs/guide/usage/linter/type-aware)

```sh
pnpm add -D oxlint-tsgolint
pnpm exec oxlint --type-aware
```

### TypeScript

ブラウザで動く Vite + React アプリには `vite-react.json` を使います。`include` や `paths` は利用側の `tsconfig.json` に書きます。

```json
{
  "extends": "@kasahara-t/tsconfig/vite-react.json",
  "include": ["src"]
}
```

Node.js の ESM スクリプトには `node.json` を使います。以下は、`package.json` に `"type": "module"` を指定し、開発依存に `@types/node` を追加したプロジェクトの例です。

```json
{
  "extends": "@kasahara-t/tsconfig/node.json",
  "include": ["scripts/**/*.ts"]
}
```

型チェックの共通設定だけを使う場合は `@kasahara-t/tsconfig/base.json` を指定します。

### Oxfmt

`oxfmt.config.mts` で共通設定を読み込むと、JSDoc の整形と import の並べ替えが有効になります。import のグループ順を変えるときは、プロジェクト側で `sortImports.groups` を指定します。以下は型の import を先頭にまとめる例です。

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

#### アーキテクチャ別の import 順

採用している構成に合わせて、テンプレートを `oxfmt.config.mts` の `sortImports` に指定します。

| 構成                  | テンプレートの import パス                             | レイヤー順                                                       |
| --------------------- | ------------------------------------------------------ | ---------------------------------------------------------------- |
| Onion Architecture    | `@kasahara-t/oxfmt-config/sort-imports/onion`          | `domain` → `application` → `infrastructure` → `presentation`     |
| Feature-Sliced Design | `@kasahara-t/oxfmt-config/sort-imports/feature-sliced` | `shared` → `entities` → `features` → `widgets` → `pages` → `app` |

Onion Architecture を使うプロジェクトの設定例です。Feature-Sliced Design の場合は、表の対応するパスから読み込みます。

```js
import base from '@kasahara-t/oxfmt-config';
import sortImports from '@kasahara-t/oxfmt-config/sort-imports/onion';

export default { ...base, sortImports };
```

`@/domain/order` や `~/entities/user` のようなパスをレイヤーごとにまとめます。型だけの import も参照先と同じグループに入り、グループの間には空行が入ります。

## 開発と公開

mise はルートの `package.json` から Node.js と pnpm のバージョンを読みます。インストールには `mise.lock` に対応する項目が必要です。ロックファイルの初回生成やバージョン変更時の更新には `mise lock --platform macos-arm64,linux-x64` を使います。

```sh
mise trust
mise install
```

ツールの準備後、`postinstall` が `pnpm-lock.yaml` に従って依存をインストールし、`lefthook.yml` のフックを登録します。

Lefthook はコミット前に作業ツリーの整形を確認し、push 前に lint を実行します。手動で確認するときは以下のコマンドを使います。

```sh
mise exec -- pnpm run lint
mise exec -- pnpm run format:check
mise exec -- pnpm run typecheck
mise exec -- pnpm run build
```

整形を反映するには `mise exec -- pnpm run format` を実行します。lint と整形のコマンドは、利用するプリセットを先にビルドします。

各パッケージの `src/` にある TypeScript を編集します。`pnpm pack` は `prepack` で `dist/` を生成します。Oxlint と Oxfmt はミニファイした JavaScript、TypeScript 用の設定は JSON として配布します。

再公開するパッケージはバージョンを上げます。公開前に tarball の中身を確認します。次は Oxlint パッケージの例です。

```sh
pack_dir=$(mktemp -d)
mise exec -- pnpm --filter @kasahara-t/oxlint-config pack --pack-destination "$pack_dir"
tar -tzf "$pack_dir"/*.tgz
```

GitHub Packages に `write:packages` 権限のあるトークンで認証し、対象パッケージを公開します。

```sh
mise exec -- pnpm --filter @kasahara-t/oxlint-config publish
```

初回の公開後は、GitHub の **Package settings → Change visibility** で **Public** を選びます。 [パッケージの公開範囲](https://docs.github.com/ja/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility#configuring-visibility-of-packages-for-your-personal-account)
