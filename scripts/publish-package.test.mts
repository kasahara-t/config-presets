import { equal, match } from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const SUCCESS = 0;
const FAILURE = 1;

const pack = (cwd: string, version: string) => {
  const archive = path.join(cwd, 'config.tgz');
  const manifest = { name: '@example/config', version };
  fs.mkdirSync(path.join(cwd, 'package'));
  fs.writeFileSync(path.join(cwd, 'package/package.json'), JSON.stringify(manifest));
  execFileSync('tar', ['-czf', archive, 'package/package.json'], { cwd });
  return archive;
};

const runStage = (
  version: string,
  metadata: unknown,
  { viewStatus = SUCCESS, stageStatus = SUCCESS } = {},
) => {
  using directory = fs.mkdtempDisposableSync(path.join(os.tmpdir(), 'publish-package-'));
  const cwd = fs.realpathSync(directory.path);
  const archive = pack(cwd, version);
  const log = path.join(cwd, 'submissions');
  fs.writeFileSync(log, '');
  fs.writeFileSync(
    path.join(cwd, 'npm'),
    `#!/bin/sh
if [ "$1" = view ]; then
  echo "$VIEW_RESPONSE"
  exit "$VIEW_STATUS"
fi
echo "$@" >> submissions
[ "$1" = stage ] && [ "$2" = publish ] || exit 2
exit "$STAGE_STATUS"
`,
    { mode: 0o755 },
  );

  const script = path.join(import.meta.dirname, 'publish-package.mts');
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, 'config.tgz'], {
    cwd,
    encoding: 'utf8',
    env: {
      PATH: `${cwd}:/usr/bin:/bin`,
      STAGE_STATUS: String(stageStatus),
      VIEW_RESPONSE: JSON.stringify(metadata),
      VIEW_STATUS: String(viewStatus),
      npm_config_dry_run: 'true',
      npm_config_offline: 'true',
    },
  });
  return { archive, status, stderr, stdout, submissions: fs.readFileSync(log, 'utf8') };
};

test('latest が 0.1.9 なら 0.1.10 の配布物を一度だけ承認待ちにする', () => {
  const result = runStage('0.1.10', { version: '0.1.9', versions: ['0.1.9'] });
  equal(result.status, SUCCESS, result.stderr);
  equal(result.submissions, `stage publish ${result.archive} --access public --ignore-scripts\n`);
});

test('承認待ちへの登録に失敗したら直接公開を試さず異常終了する', () => {
  const result = runStage(
    '0.1.10',
    { version: '0.1.9', versions: ['0.1.9'] },
    { stageStatus: FAILURE },
  );
  equal(result.status, FAILURE);
  equal(result.submissions, `stage publish ${result.archive} --access public --ignore-scripts\n`);
});

test('latest より新しくても公開済みなら送信しない', () => {
  const result = runStage('0.1.10', { version: '0.1.9', versions: ['0.1.9', '0.1.10'] });
  equal(result.status, SUCCESS, result.stderr);
  equal(result.submissions, '');
  match(result.stdout, /already published/u);
});

test('未公開でも latest より古いバージョンは送信しない', () => {
  const result = runStage('0.1.9', { version: '0.1.10', versions: ['0.1.10'] });
  equal(result.status, SUCCESS, result.stderr);
  equal(result.submissions, '');
  match(result.stdout, /superseded/u);
});

test('npm の照会に失敗したら応答があっても送信せず異常終了する', () => {
  const result = runStage(
    '0.1.10',
    { version: '0.1.9', versions: ['0.1.9'] },
    { viewStatus: FAILURE },
  );
  equal(result.status, FAILURE);
  equal(result.submissions, '');
  match(result.stderr, /npm view @example\/config/u);
});

test('npm の応答に versions がなければ送信せず異常終了する', () => {
  const result = runStage('0.1.10', { version: '0.1.9' });
  equal(result.status, FAILURE);
  equal(result.submissions, '');
  match(result.stderr, /"versions"/u);
});

test('latest が安定版でなければ送信せず異常終了する', () => {
  const result = runStage('0.1.10', { version: '0.1.9-beta', versions: ['0.1.9-beta'] });
  equal(result.status, FAILURE);
  equal(result.submissions, '');
  match(result.stderr, /Expected a stable version/u);
});

test('配布物のバージョンが安定版でなければ送信せず異常終了する', () => {
  const result = runStage('0.1.10-beta', { version: '0.1.9', versions: ['0.1.9'] });
  equal(result.status, FAILURE);
  equal(result.submissions, '');
  match(result.stderr, /Expected a stable version/u);
});
