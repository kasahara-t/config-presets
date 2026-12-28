import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import semver from 'semver';

const hasVersionBump = (previous: unknown, current: unknown, file = 'package.json'): boolean => {
  const isStableVersion = (version: unknown): version is string =>
    typeof version === 'string' && semver.valid(version) === version && !semver.prerelease(version);

  assert(isStableVersion(previous), `${file}: previous version must be stable (X.Y.Z)`);
  assert(isStableVersion(current), `${file}: current version must be stable (X.Y.Z)`);

  if (current !== previous) {
    const allowed = (['patch', 'minor', 'major'] as const).map((level) =>
      semver.inc(previous, level),
    );
    assert(
      allowed.includes(current),
      `${file}: ${previous} -> ${current}, expected ${allowed.join(', ')} or no change`,
    );
    return true;
  }
  return false;
};

if (import.meta.main) {
  const { ARCHIVE_DIR, BEFORE, RUNNER_TEMP } = process.env;
  const [, , ...packagePaths] = process.argv;
  const packages: string[] = [];
  assert(
    ARCHIVE_DIR && BEFORE && RUNNER_TEMP && packagePaths.length,
    'Expected ARCHIVE_DIR, BEFORE, RUNNER_TEMP and package paths',
  );

  fs.mkdirSync(path.join(RUNNER_TEMP, 'release'));
  for (const packagePath of packagePaths) {
    const file = path.join(packagePath, 'package.json');
    const { version: previous } = JSON.parse(
      childProcess.execFileSync('git', ['show', `${BEFORE}:${file}`], { encoding: 'utf8' }),
    );
    const { version: current } = JSON.parse(fs.readFileSync(file, 'utf8'));

    if (hasVersionBump(previous, current, file)) {
      const packageDir = path.basename(packagePath);
      const tarball = `${packageDir}.tgz`;
      fs.copyFileSync(path.join(ARCHIVE_DIR, tarball), path.join(RUNNER_TEMP, 'release', tarball));
      packages.push(packageDir);
    }
  }

  console.log(`node-version=${process.versions.node}`);
  console.log(`packages=${JSON.stringify(packages)}`);
}

export { hasVersionBump };
