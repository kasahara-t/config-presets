# 共有設定の開発と公開

Oxlint・TypeScript・Oxfmt の共有設定は、それぞれ別の npm パッケージです。
変更するパッケージの `src/` を編集し、`mise run verify` で検証します。
Pull Request を `main` にマージすると、GitHub Actions が `version` を上げたパッケージだけを npm に公開します。

## 目的別の目次

- [開発環境を準備する](#開発環境を準備する)
  - [mise.lock を更新する](#miselock-を更新する)
- [共有設定を変更する](#共有設定を変更する)
- [変更をローカルで検証する](#変更をローカルで検証する)
  - [JSON の読み取りでエラーや警告が出たとき](#json-の読み取りでエラーや警告が出たとき)
- [コミットから Pull Request までの検査を確認する](#コミットから-pull-request-までの検査を確認する)
- [npm の自動公開を初めて設定する](#npm-の自動公開を初めて設定する)
- [新しいバージョンを公開する](#新しいバージョンを公開する)
  - [バージョンを上げる](#バージョンを上げる)
  - [公開対象を確認してマージする](#公開対象を確認してマージする)
- [公開に失敗したとき](#公開に失敗したとき)
- [プロジェクトで共有設定を使う](README.md)

## 開発環境を準備する

mise 2026.12.20 以降を使い、リポジトリのルートで次のコマンドを実行します。

```sh
mise trust
mise install
```

mise はルートの [`package.json`](package.json) から Node.js と pnpm のバージョンを読みます。
ツールの準備後、`postinstall` が `pnpm-lock.yaml` に従って依存パッケージをインストールし、[`lefthook.yml`](lefthook.yml) のフックを登録します。

検証に使う Oxlint・TypeScript・Oxfmt のバージョンは、各パッケージの `package.json` と [`pnpm-workspace.yaml`](pnpm-workspace.yaml) の `catalog` で確認できます。

### mise.lock を更新する

インストールには [`mise.lock`](mise.lock) に対応する項目が必要です。
ロックファイルの初回生成時やバージョン変更時は `mise lock --platform macos-arm64,linux-x64` を実行します。

## 共有設定を変更する

例えば Oxlint で React だけに適用するルールは `react.ts` に、Node.js や Vitest にも共通するルールは `base.ts` に書きます。

| パッケージ | 共通設定                                      | 用途別の設定                                                                                                                                             |
| ---------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Oxlint     | [base.ts](packages/oxlint-config/src/base.ts) | [React](packages/oxlint-config/src/react.ts)・[Node.js](packages/oxlint-config/src/node.ts)・[Vitest](packages/oxlint-config/src/vitest.ts)              |
| TypeScript | [base.ts](packages/tsconfig/src/base.ts)      | [Vite + React](packages/tsconfig/src/vite-react.ts)・[Node.js](packages/tsconfig/src/node.ts)                                                            |
| Oxfmt      | [base.ts](packages/oxfmt-config/src/base.ts)  | [Onion Architecture](packages/oxfmt-config/src/sort-imports-onion.ts)・[Feature-Sliced Design](packages/oxfmt-config/src/sort-imports-feature-sliced.ts) |

整形を反映するには `mise exec -- pnpm run format` を実行します。
lint と整形のコマンドは、利用するプリセットを先にビルドします。

## 変更をローカルで検証する

```sh
mise run verify
```

全検査を実行すると、`tarballs/` に各パッケージの配布物ができます。
バージョンの比較元は既定で `origin/main` です。別のコミットと比較するには、環境変数 `BEFORE` にそのコミットを指定します。

`pnpm pack` は `prepack` で `dist/` を生成します。
Oxlint と Oxfmt の設定はミニファイした JavaScript、TypeScript の設定は JSON として配布します。

### JSON の読み取りでエラーや警告が出たとき

このリポジトリでは、`schema.parse(JSON.parse(text))` のように、JSON の読み取り結果を直接 `parse` または `safeParse` に渡します。
[`@kasahara-t/no-unvalidated-json-parse`](oxlint.config.mts) は、未検証の読み取りを次のように扱います。

- 対象パッケージの `dependencies` または `devDependencies` に Zod か Valibot がある場合はエラーにします。
- それ以外の場合は警告にします。

## コミットから Pull Request までの検査を確認する

Lefthook は Betterleaks で機密情報を検査します。

- コミット前に、ステージした差分を検査します。
- push 前に、送信するコミットの履歴とメッセージを検査します。Lefthook が送信対象のファイル差分を検出しない場合は、この検査を省略します。

Pull Request では [CI](.github/workflows/ci.yml) が Git 履歴の機密情報、整形、依存パッケージの既知の脆弱性を毎回検査します。
残りの検査は、変更ファイルと [`mise.toml`](mise.toml) の各タスクの `sources` を照らし合わせて選びます。
例えば README だけを変更した場合は、梱包やテストを省きます。

## npm の自動公開を初めて設定する

各パッケージで初めて自動公開する直前に、npm で次の設定を行います。

1. Settings → Trusted publishing で GitHub Actions を選びます。
2. `kasahara-t/config-presets` の `publish.yml` を指定します。Environment は空欄にします。
3. `npm publish` を許可して登録します。

**登録後 2 日以内**に初回の自動公開に成功すると、npm が設定を有効にします。
[登録期限](https://docs.npmjs.com/trusted-publishers/#trusted-publisher-configuration-expiry)が切れたら、該当する登録を削除して作り直します。

## 新しいバージョンを公開する

### バージョンを上げる

公開するパッケージの `package.json` で `version` を上げます。
例えば Oxlint だけを公開する場合は、[`packages/oxlint-config/package.json`](packages/oxlint-config/package.json) の `version` を `0.1.0` から `0.1.1` に上げます。

バージョンには `メジャー.マイナー.パッチ` 形式の安定版を指定します。
CI と Publish は [node-semver](https://github.com/npm/node-semver) でパッケージごとに次のパッチ版、マイナー版、メジャー版を計算します。

| 現在のバージョン | 次のパッチ版 | 次のマイナー版 | 次のメジャー版 |
| ---------------- | ------------ | -------------- | -------------- |
| `0.1.9`          | `0.1.10`     | `0.2.0`        | `1.0.0`        |

バージョンを据え置いたパッケージは公開対象から外れます。
バージョンを飛ばしたり引き下げたりすると CI が失敗します。

### 公開対象を確認してマージする

Pull Request でバージョンの検査が実行された場合は、`verify` ジョブの「Verify affected tasks」を開きます。
`verify:changed:versions` の出力で公開候補を確認できます。

公開するには Pull Request を `main` にマージします。
`main` への push で [Publish](.github/workflows/publish.yml) が次の順にジョブを実行します。

1. `prepare` ジョブは push 前後のバージョンを比較します。更新がなければここで終了します。更新があれば依存パッケージの署名を確認し、バージョンが上がったパッケージだけを梱包・検査します。
2. `publish` ジョブはその配布物を npm に公開します。

## 公開に失敗したとき

原因を解消してから GitHub Actions で失敗したジョブを再実行します。
公開済みのバージョンと npm の `latest` 以下のバージョンはスキップします。
