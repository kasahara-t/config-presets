import { equal, throws } from 'node:assert/strict';
import { suite, test } from 'node:test';

import { hasVersionBump } from './select-packages.mts';

suite('公開対象の判定', () => {
  test('バージョンを据え置いたパッケージは公開対象から外す', () => {
    equal(hasVersionBump('0.1.9', '0.1.9'), false);
  });

  test('次のパッチ版に上げたパッケージは公開対象にする', () => {
    equal(hasVersionBump('0.1.9', '0.1.10'), true);
  });

  test('次のマイナー版に上げたパッケージは公開対象にする', () => {
    equal(hasVersionBump('0.1.9', '0.2.0'), true);
  });

  test('次のメジャー版に上げたパッケージは公開対象にする', () => {
    equal(hasVersionBump('0.1.9', '1.0.0'), true);
  });
});

suite('バージョンの検証', () => {
  test('X.Y.Z 形式でないバージョンは据え置いても拒否する', () => {
    throws(() => hasVersionBump('v0.1.0', 'v0.1.0'), /previous version/u);
  });

  test('バージョンを飛ばした更新は拒否する', () => {
    throws(() => hasVersionBump('0.1.0', '0.1.3'), /0\.1\.0.*0\.1\.3/u);
  });

  test('バージョンの引き下げは拒否する', () => {
    throws(() => hasVersionBump('0.1.0', '0.0.9'), /0\.1\.0.*0\.0\.9/u);
  });

  test('比較元がプレリリース版ならエラーに比較元と明記する', () => {
    throws(() => hasVersionBump('0.1.0-beta', '0.1.0'), /previous version/u);
  });

  test('変更後がプレリリース版ならエラーに変更後と明記する', () => {
    throws(() => hasVersionBump('0.1.0', '0.1.0-beta'), /current version/u);
  });
});
