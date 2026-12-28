import { describe, it } from 'node:test';

import { RuleTester } from 'oxlint/plugins-dev';

import { literalConstCase } from './literal-const-case.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

tester.run('literal-const-case', literalConstCase, {
  invalid: [
    {
      code: 'const timeoutMs = 3000;',
      errors: [{ column: 6, endColumn: 15, message: /UPPER_SNAKE_CASE/u }],
      name: '数値を直接代入した定数の名前を指摘する',
    },
    {
      code: "export const baseUrl = '/api';",
      errors: 1,
      name: '文字列を直接代入した export const を指摘する',
    },
    {
      code: 'const enabled = false, fallback = null, count = 0n;',
      errors: 3,
      name: '一度に宣言した真偽値、null、BigInt の定数を個別に指摘する',
    },
    {
      code: "const mode = 'dev' as const; const code = 200 satisfies number;",
      errors: 2,
      name: 'as const や satisfies が付いても指摘する',
    },
    {
      code: 'const offset = -1; const label = `fixed`;',
      errors: 2,
      name: '負数と式を含まないテンプレートリテラルを指摘する',
    },
    {
      code: 'const offset = -(1 as const); const limit = +(2 satisfies number); const delta = -(<bigint>3n);',
      errors: 3,
      name: '符号の内側に型表明や satisfies があっても数値と BigInt の定数を指摘する',
    },
    {
      code: 'const _MAX = 1, MAX__VALUE = 2, VALUE_ = 3;',
      errors: 3,
      name: '先頭、連続、末尾のアンダースコアを指摘する',
    },
  ],
  valid: [
    {
      code: "export const API_V2_URL = '/v2'; const MAX = 5;",
      name: '英大文字と数字を使った UPPER_SNAKE_CASE を許可する',
    },
    { code: 'function load() { const timeoutMs = 3000; }', name: '関数内の定数を除外する' },
    { code: '{ const localName = "value"; }', name: 'ブロック内の定数を除外する' },
    {
      code: 'namespace Config { export const port = 80; }',
      name: '名前空間内の export const を除外する',
    },
    { code: 'let count = 0; var enabled = false;', name: 'let と var を除外する' },
    {
      code: "const { length } = 'word'; const [first] = 'abc';",
      name: 'リテラルを分割代入した変数を除外する',
    },
    { code: 'for (const start = 0; start < 1;) { break; }', name: 'ループ内の定数を除外する' },
    { code: 'declare const version: string;', name: '初期値のない宣言を除外する' },
    {
      code: 'const value = load(); const next = value + 1; const copy = value;',
      name: '関数の戻り値、計算結果、変数の参照を除外する',
    },
    {
      code: 'const offset = -(value as number); const sum = +(1 + 2); const count = +"1";',
      name: '符号が付いた変数、計算式、文字列は除外する',
    },
    { code: `const url = \`/users/\${id}\`;`, name: '式を含むテンプレートリテラルを除外する' },
    {
      code: 'const flags = ["a"] as const; const options = {}; const pattern = /foo/u;',
      name: '配列、オブジェクト、正規表現を除外する',
    },
  ],
});
