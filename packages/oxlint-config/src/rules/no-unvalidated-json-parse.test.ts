import { describe, it } from 'node:test';

import { RuleTester } from 'oxlint/plugins-dev';

import { noUnvalidatedJsonParse } from './no-unvalidated-json-parse.ts';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } });

tester.run('no-unvalidated-json-parse', noUnvalidatedJsonParse, {
  invalid: [
    {
      code: 'const user = JSON.parse(text);',
      errors: [{ message: /schema/u }],
      name: '検証せずに JSON を変数に入れたら指摘する',
    },
    {
      code: 'const user: User = JSON.parse(text); const other = JSON.parse(text) as User;',
      errors: 2,
      name: '型注釈や型表明だけでは検証したとみなさない',
    },
    {
      code: "const { name } = JSON['parse'](text);",
      errors: 1,
      name: 'ブラケット記法で読み込んだ JSON の分割代入を指摘する',
    },
    {
      code: 'const id = globalThis.JSON.parse(text).id;',
      errors: 1,
      name: 'グローバルの JSON から未検証のプロパティを読み出したら指摘する',
    },
    {
      code: 'consume(JSON.parse(text));',
      errors: 1,
      name: '検証と無関係な呼び出しに渡しても指摘する',
    },
    {
      code: 'Date.parse(JSON.parse(text));',
      errors: 1,
      name: 'Date.parse をスキーマの検証と区別する',
    },
    {
      code: 'JSON[`parse`](text);',
      errors: 1,
      name: '固定文字列のテンプレートリテラルで parse を指定しても指摘する',
    },
    {
      code: 'schema.parse(JSON.parse(text).user);',
      errors: 1,
      name: 'スキーマに渡す前にプロパティを参照したら指摘する',
    },
    {
      code: 'schema.safeParse(value, JSON.parse(options));',
      errors: 1,
      name: '検証対象以外の引数に渡したら指摘する',
    },
    {
      code: "import * as v from 'valibot'; v.parse(JSON.parse(text), data);",
      errors: 1,
      name: 'Valibot のスキーマの位置に渡したら指摘する',
    },
    {
      code: 'const parse = (schema, input) => input; parse(schema, JSON.parse(text));',
      errors: 1,
      name: '同名のローカル関数に渡しても指摘する',
    },
    {
      code: 'const parse = JSON.parse; const { parse: read } = JSON;',
      errors: 2,
      name: '別名で使うために JSON.parse を取り出したら指摘する',
    },
    {
      code: 'let read; ({ parse: read } = JSON);',
      errors: 1,
      name: '宣言済みの変数への分割代入で JSON.parse を取り出しても指摘する',
    },
  ],
  valid: [
    { code: 'JSON.stringify(value);', name: 'JSON の文字列化は許可する' },
    {
      code: 'const user = schema.parse(JSON.parse(text));',
      name: 'スキーマの parse に直接渡せる',
    },
    {
      code: "import { z } from 'zod'; z.string().safeParse(JSON.parse(text));",
      name: 'その場で定義した Zod のスキーマの safeParse に直接渡せる',
    },
    {
      code: "import * as v from 'valibot'; v.parse(schema, JSON.parse(text));",
      name: 'Valibot の parse の第2引数に直接渡せる',
    },
    {
      code: "import { safeParse as validate } from 'valibot'; validate(schema, JSON.parse(text));",
      name: '別名で読み込んだ Valibot の safeParse に直接渡せる',
    },
    {
      code: 'function read(JSON) { return JSON.parse(text); }',
      name: '同名の引数をグローバルの JSON と区別する',
    },
    {
      code: 'parser.parse(text); JSON[method](text);',
      name: '別のパーサーや静的に特定できないメソッドは対象外にする',
    },
  ],
});
