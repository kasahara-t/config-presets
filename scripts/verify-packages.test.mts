import { deepEqual, doesNotThrow, throws } from 'node:assert/strict';
import { suite, test } from 'node:test';

import {
  targetDirectories,
  verifyFiles,
  verifyIntegrity,
  verifyManifest,
} from './verify-packages.mts';

suite('梱包と検査の対象', () => {
  test('CI では指定したパッケージをすべて検査する', () => {
    deepEqual(targetDirectories(['packages/oxlint-config', 'packages/tsconfig']), [
      'packages/oxlint-config',
      'packages/tsconfig',
    ]);
  });

  test('Publish ではバージョンが上がったパッケージだけを検査する', () => {
    deepEqual(targetDirectories(['--selected', '["oxfmt-config"]']), ['packages/oxfmt-config']);
  });

  test('公開対象が複数なら指定された順番で検査する', () => {
    deepEqual(targetDirectories(['--selected', '["tsconfig","oxlint-config"]']), [
      'packages/tsconfig',
      'packages/oxlint-config',
    ]);
  });

  test('公開対象と追加のパスを混在させたら拒否する', () => {
    throws(() => targetDirectories(['--selected', '["tsconfig"]', 'packages/oxlint-config']));
  });

  test('公開対象が空なら全パッケージの検査に切り替えずに停止する', () => {
    throws(() => targetDirectories(['--selected', '[]']));
  });

  test('公開対象が packages の外を指していたら拒否する', () => {
    throws(() => targetDirectories(['--selected', '["../scripts"]']));
  });
});

suite('配布ファイルの一覧', () => {
  test('package.json、LICENSE、exports のファイルがそろっていれば順序を問わない', () => {
    doesNotThrow(() =>
      verifyFiles({ '.': './dist/base.js', './node': './dist/node.js' }, [
        'package/package.json',
        'package/dist/node.js',
        'package/LICENSE',
        'package/dist/base.js',
      ]),
    );
  });

  test('LICENSE が欠けていれば拒否する', () => {
    const files = ['package/package.json', 'package/dist/base.js'];
    throws(() => verifyFiles({ '.': './dist/base.js' }, files), /LICENSE/u);
  });

  test('exports にあるファイルが欠けていれば拒否する', () => {
    const files = ['package/package.json', 'package/LICENSE'];
    throws(() => verifyFiles({ '.': './dist/base.js' }, files), /base\.js/u);
  });

  test('同じファイルが二重に含まれていれば拒否する', () => {
    throws(
      () =>
        verifyFiles({ '.': './dist/base.js' }, [
          'package/package.json',
          'package/LICENSE',
          'package/dist/base.js',
          'package/dist/base.js',
        ]),
      /base\.js/u,
    );
  });

  test('公開対象外のファイルが紛れ込んでいれば拒否する', () => {
    throws(
      () =>
        verifyFiles({ '.': './dist/base.js' }, [
          'package/package.json',
          'package/LICENSE',
          'package/dist/base.js',
          'package/src/base.ts',
        ]),
      /base\.ts/u,
    );
  });
});

const MANIFEST_PATH = 'packages/config/package.json';
const source = {
  exports: { '.': './dist/base.js', './node': './dist/node.js' },
  license: 'MIT' as const,
  name: '@example/config',
  version: '0.1.0',
};
const packed = {
  ...source,
  publishConfig: { access: 'public', registry: 'https://registry.npmjs.org/' },
};

const verifyPackedManifest = (manifest: unknown) =>
  verifyManifest(MANIFEST_PATH, source, JSON.stringify(manifest));

suite('配布する package.json', () => {
  test('名前、バージョン、exports が一致し、MIT 表記と公開設定が正しければ許可する', () => {
    doesNotThrow(() => verifyPackedManifest({ ...packed, license: 'MIT' }));
  });

  test('license が欠けていれば拒否する', () => {
    const { license: _license, ...withoutLicense } = packed;
    throws(() => verifyPackedManifest(withoutLicense), /invalid license/u);
  });

  test('license が MIT 以外なら拒否する', () => {
    throws(() => verifyPackedManifest({ ...packed, license: 'ISC' }), /invalid license/u);
  });

  for (const [field, value] of Object.entries({ name: 'other', version: '0.1.1' })) {
    test(`${field} が元の値と異なれば該当する項目を示して拒否する`, () => {
      throws(() => verifyPackedManifest({ ...packed, [field]: value }), {
        message: `packages/config/package.json: invalid ${field}`,
      });
    });
  }
});

suite('配布する exports', () => {
  test('配布時に exports の参照先が存在しないファイルに変われば拒否する', () => {
    const exports = { ...source.exports, './node': './dist/missing.js' };
    throws(() => verifyPackedManifest({ ...packed, exports }), /invalid exports/u);
  });

  test('ファイルがそろっていても公開名と参照先の組み合わせが変われば拒否する', () => {
    const exports = { '.': './dist/node.js', './node': './dist/base.js' };
    throws(() => verifyPackedManifest({ ...packed, exports }), /invalid exports/u);
  });

  test('参照先が同じでも公開名が変われば拒否する', () => {
    const exports = { '.': './dist/base.js', './server': './dist/node.js' };
    throws(() => verifyPackedManifest({ ...packed, exports }), /invalid exports/u);
  });
});

suite('npm の公開設定', () => {
  test('公開先が npm 以外なら拒否する', () => {
    const publishConfig = { ...packed.publishConfig, registry: 'https://example.org/' };
    throws(
      () => verifyPackedManifest({ ...packed, publishConfig }),
      /invalid publishConfig\.registry/u,
    );
  });

  test('npm の公開先にスコープ別の公開先が併記されていれば拒否する', () => {
    const publishConfig = {
      ...packed.publishConfig,
      '@example:registry': 'https://example.invalid/',
    };
    throws(() => verifyPackedManifest({ ...packed, publishConfig }), /invalid publishConfig/u);
  });

  test('公開設定がなければ拒否する', () => {
    throws(() => verifyPackedManifest(source), /invalid publishConfig/u);
  });

  test('公開範囲が public 以外なら拒否する', () => {
    const publishConfig = { ...packed.publishConfig, access: 'restricted' };
    throws(
      () => verifyPackedManifest({ ...packed, publishConfig }),
      /invalid publishConfig\.access/u,
    );
  });
});

suite('インストール時のスクリプト', () => {
  test('ビルド用のスクリプトは許可する', () => {
    doesNotThrow(() => verifyPackedManifest({ ...packed, scripts: { build: 'tsc' } }));
  });

  test('scripts が配列なら拒否する', () => {
    throws(() => verifyPackedManifest({ ...packed, scripts: [] }), /invalid scripts/u);
  });

  for (const hook of ['preinstall', 'install', 'postinstall']) {
    test(`${hook} があれば該当するスクリプト名を示して拒否する`, () => {
      const scripts = { [hook]: 'node setup.js' };
      throws(() => verifyPackedManifest({ ...packed, scripts }), {
        message: `packages/config/package.json: invalid scripts.${hook}`,
      });
    });
  }
});

const verifyReport = (contents: string, report: unknown) =>
  verifyIntegrity('config.tgz', Buffer.from(contents), JSON.stringify(report));

suite('npm の dry-run と配布物の照合', () => {
  const integrity =
    'sha512-WT3pwQbz4DqFtPmSJU9Y8fMy57NPqJrUqORoUmhKhXv8Yjvl0PNQz0YVhALSnt+ecfuXzqVV8qez6+/JEz1R3A==';

  test('結果が1件で SHA-512 が一致すれば許可する', () => {
    doesNotThrow(() =>
      verifyReport('test package', {
        config: { integrity, version: '0.1.0' },
      }),
    );
  });

  test('配布物の内容が異なれば拒否する', () => {
    throws(() => verifyReport('changed', { config: { integrity } }), /integrity mismatch/u);
  });

  test('結果が空なら拒否する', () => {
    throws(() => verifyReport('test package', {}), /integrity mismatch/u);
  });

  test('同じ SHA-512 でも結果が複数あれば拒否する', () => {
    throws(
      () =>
        verifyReport('test package', {
          config: { integrity },
          other: { integrity },
        }),
      /integrity mismatch/u,
    );
  });
});
