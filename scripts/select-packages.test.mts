import { equal, throws } from 'node:assert/strict';
import { suite, test } from 'node:test';

import { hasVersionBump } from './select-packages.mts';

const manifest = (version: string) => ({ name: '@example/config', version });

suite('公開対象の判定', () => {
  test('バージョンを据え置いたパッケージは公開対象から外す', () => {
    equal(hasVersionBump(manifest('0.1.9'), manifest('0.1.9')), false);
  });

  test('次のパッチ版に上げたパッケージは公開対象にする', () => {
    equal(hasVersionBump(manifest('0.1.9'), manifest('0.1.10')), true);
  });

  test('次のマイナー版に上げたパッケージは公開対象にする', () => {
    equal(hasVersionBump(manifest('0.1.9'), manifest('0.2.0')), true);
  });

  test('次のメジャー版に上げたパッケージは公開対象にする', () => {
    equal(hasVersionBump(manifest('0.1.9'), manifest('1.0.0')), true);
  });
});

suite('パッケージ名とバージョンの検証', () => {
  for (const version of ['0.1.0', '0.1.1']) {
    test(`パッケージ名が変わったら 0.1.0 から ${version} への更新を拒否する`, () => {
      const previous = { name: '@example/config', version: '0.1.0' };
      const current = { name: '@example/other', version };
      throws(() => hasVersionBump(previous, current), /package name/u);
    });
  }

  test('X.Y.Z 形式でないバージョンは据え置いても拒否する', () => {
    throws(() => hasVersionBump(manifest('v0.1.0'), manifest('v0.1.0')), /previous version/u);
  });

  test('バージョンを飛ばした更新は拒否する', () => {
    throws(() => hasVersionBump(manifest('0.1.0'), manifest('0.1.3')), /0\.1\.0.*0\.1\.3/u);
  });

  test('バージョンの引き下げは拒否する', () => {
    throws(() => hasVersionBump(manifest('0.1.0'), manifest('0.0.9')), /0\.1\.0.*0\.0\.9/u);
  });

  test('比較元がプレリリース版ならエラーに比較元と明記する', () => {
    throws(() => hasVersionBump(manifest('0.1.0-beta'), manifest('0.1.0')), /previous version/u);
  });

  test('変更後がプレリリース版ならエラーに変更後と明記する', () => {
    throws(() => hasVersionBump(manifest('0.1.0'), manifest('0.1.0-beta')), /current version/u);
  });
});
