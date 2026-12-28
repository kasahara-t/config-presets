import { doesNotThrow, throws } from 'node:assert/strict';
import { suite, test } from 'node:test';

import { verifyFiles, verifyIntegrity, verifyManifest } from './verify-packages.mts';

suite('配布ファイルの一覧', () => {
  test('package.json と exports のファイルがそろっていれば順序を問わない', () => {
    doesNotThrow(() =>
      verifyFiles({ '.': './dist/base.js', './node': './dist/node.js' }, [
        'package/package.json',
        'package/dist/node.js',
        'package/dist/base.js',
      ]),
    );
  });

  test('exports にあるファイルが欠けていれば拒否する', () => {
    throws(() => verifyFiles({ '.': './dist/base.js' }, ['package/package.json']), /base\.js/u);
  });

  test('同じファイルが二重に含まれていれば拒否する', () => {
    throws(
      () =>
        verifyFiles({ '.': './dist/base.js' }, [
          'package/package.json',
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
          'package/dist/base.js',
          'package/src/base.ts',
        ]),
      /base\.ts/u,
    );
  });
});

const MANIFEST_PATH = 'packages/config/package.json';
const source = { name: '@example/config', version: '0.1.0' };
const packed = {
  name: source.name,
  publishConfig: { access: 'public', registry: 'https://registry.npmjs.org/' },
  version: source.version,
};

suite('配布する package.json', () => {
  test('名前とバージョンが一致し、npm への公開設定が正しければ許可する', () => {
    doesNotThrow(() => verifyManifest(MANIFEST_PATH, source, packed));
  });

  for (const [field, value] of Object.entries({ name: 'other', version: '0.1.1' })) {
    test(`${field} が元の値と異なれば該当する項目を示して拒否する`, () => {
      throws(() => verifyManifest(MANIFEST_PATH, source, { ...packed, [field]: value }), {
        message: `packages/config/package.json: invalid ${field}`,
      });
    });
  }

  test('公開先が npm 以外なら拒否する', () => {
    const publishConfig = { ...packed.publishConfig, registry: 'https://example.org/' };
    throws(
      () => verifyManifest(MANIFEST_PATH, source, { ...packed, publishConfig }),
      /invalid publishConfig\.registry/u,
    );
  });

  test('公開設定がなければ拒否する', () => {
    const { name, version } = packed;
    throws(
      () => verifyManifest(MANIFEST_PATH, source, { name, version }),
      /invalid publishConfig/u,
    );
  });

  test('公開範囲が public 以外なら拒否する', () => {
    const publishConfig = { ...packed.publishConfig, access: 'restricted' };
    throws(
      () => verifyManifest(MANIFEST_PATH, source, { ...packed, publishConfig }),
      /invalid publishConfig\.access/u,
    );
  });
});

suite('インストール時のスクリプト', () => {
  test('ビルド用のスクリプトは許可する', () => {
    doesNotThrow(() =>
      verifyManifest(MANIFEST_PATH, source, { ...packed, scripts: { build: 'tsc' } }),
    );
  });

  test('scripts が配列なら拒否する', () => {
    throws(
      () => verifyManifest(MANIFEST_PATH, source, { ...packed, scripts: [] }),
      /invalid scripts/u,
    );
  });

  for (const hook of ['preinstall', 'install', 'postinstall']) {
    test(`${hook} があれば該当するスクリプト名を示して拒否する`, () => {
      const scripts = { [hook]: 'node setup.js' };
      throws(() => verifyManifest(MANIFEST_PATH, source, { ...packed, scripts }), {
        message: `packages/config/package.json: invalid scripts.${hook}`,
      });
    });
  }
});

suite('npm の dry-run と配布物の照合', () => {
  const integrity =
    'sha512-WT3pwQbz4DqFtPmSJU9Y8fMy57NPqJrUqORoUmhKhXv8Yjvl0PNQz0YVhALSnt+ecfuXzqVV8qez6+/JEz1R3A==';

  test('結果が1件で SHA-512 が一致すれば許可する', () => {
    doesNotThrow(() =>
      verifyIntegrity('config.tgz', Buffer.from('test package'), {
        config: { integrity, version: '0.1.0' },
      }),
    );
  });

  test('配布物の内容が異なれば拒否する', () => {
    throws(
      () => verifyIntegrity('config.tgz', Buffer.from('changed'), { config: { integrity } }),
      /integrity mismatch/u,
    );
  });

  test('結果が空なら拒否する', () => {
    throws(
      () => verifyIntegrity('config.tgz', Buffer.from('test package'), {}),
      /integrity mismatch/u,
    );
  });

  test('同じ SHA-512 でも結果が複数あれば拒否する', () => {
    throws(
      () =>
        verifyIntegrity('config.tgz', Buffer.from('test package'), {
          config: { integrity },
          other: { integrity },
        }),
      /integrity mismatch/u,
    );
  });
});
