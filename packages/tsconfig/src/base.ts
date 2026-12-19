// https://www.typescriptlang.org/ja/tsconfig/
export default {
  compilerOptions: {
    // TypeScript のソースを、拡張子付きのパスで参照できるようにする。
    allowImportingTsExtensions: true,
    // 同じブロックで return や throw の後に残ったコードなど、到達不能な処理をエラーにする。
    allowUnreachableCode: false,
    // 未使用のラベルをエラーにする。() => { ready: true } では ready: がラベルになる。
    allowUnusedLabels: false,
    // 型除去で処理する環境に合わせ、enum など変換が必要な構文を検出する。
    erasableSyntaxOnly: true,
    // オプション項目では、キーの省略と明示的な undefined を区別する。
    exactOptionalPropertyTypes: true,
    // 宣言だけの const enum の参照など、単一ファイルの変換で扱えない書き方を検出する。
    isolatedModules: true,
    // 実装ファイルに import がなくても、トップレベルの宣言をモジュール内に置く。
    moduleDetection: 'force',
    // 成果物の生成はプロジェクト側に任せ、tsc は型チェックに使う。
    noEmit: true,
    // 処理のある case で break などを忘れ、次の分岐に進む書き方を検出する。
    noFallthroughCasesInSwitch: true,
    // 親クラスで実装済みのメンバーを上書きするときは、override で明示する。
    noImplicitOverride: true,
    // 値を返す分岐がある関数で、return せずに末尾まで進む経路を検出する。
    noImplicitReturns: true,
    // インデックスシグネチャだけで定義されるキーは、obj['key'] のように参照する。
    noPropertyAccessFromIndexSignature: true,
    // 未登録のキーや配列の範囲外を読み出す場合にも、値がないときの処理を求める。
    noUncheckedIndexedAccess: true,
    // 初期化用の import './setup' でも、解決できないパスを型エラーにする。
    noUncheckedSideEffectImports: true,
    // 参照されなくなったローカル変数やインポートを検出する。
    noUnusedLocals: true,
    // 関数の実装で使われていない仮引数を検出する。
    noUnusedParameters: true,
    // 宣言ファイル自体の検査を省き、型チェックにかかる時間を抑える。
    skipLibCheck: true,
    // 暗黙の any や null の扱いを含め、厳格な型検査をまとめて有効にする。
    strict: true,
    // グローバル型を追加するための @types パッケージの自動読み込みを止める。
    types: [],
    // 型だけの参照を import type で明示し、実行時に読み込む依存が分かるようにする。
    verbatimModuleSyntax: true,
  },
};
