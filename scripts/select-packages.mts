import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import semver from 'semver';

const hasVersionBump = (previous: unknown, current: unknown, file = 'package.json'): boolean => {
    assert(
      isStableVersion(previous) && isStableVersion(current),
      `${file}: expected a stable version (X.Y.Z)`,
    );
    if (current === previous) {
      return false;
    }

    const allowed = (['patch', 'minor', 'major'] as const).map((level) =>
      semver.inc(previous, level),
    );
    assert(
      allowed.includes(current),
      `${file}: ${previous} -> ${current}, expected ${allowed.join(', ')} or no change`,
    );
    return true;
  },
  isStableVersion = (version: unknown): version is string =>
    typeof version === 'string' && semver.valid(version) === version && !semver.prerelease(version);

if (import.meta.main) {
  const { ARCHIVE_DIR, BEFORE, RUNNER_TEMP } = process.env,
    [, , ...packagePaths] = process.argv,
    packages: string[] = [];
  assert(
    ARCHIVE_DIR && BEFORE && RUNNER_TEMP && packagePaths.length,
    'Expected ARCHIVE_DIR, BEFORE, RUNNER_TEMP and package paths',
  );

  fs.mkdirSync(path.join(RUNNER_TEMP, 'release'));
  for (const packagePath of packagePaths) {
    const file = path.join(packagePath, 'package.json'),
      { version: previous } = JSON.parse(
        childProcess.execFileSync('git', ['show', `${BEFORE}:${file}`], { encoding: 'utf8' }),
      ),
      { version: current } = JSON.parse(fs.readFileSync(file, 'utf8'));

    if (hasVersionBump(previous, current, file)) {
      const packageDir = path.basename(packagePath),
        tarball = `${packageDir}.tgz`;
      fs.copyFileSync(path.join(ARCHIVE_DIR, tarball), path.join(RUNNER_TEMP, 'release', tarball));
      packages.push(packageDir);
    }
  }

  console.log(`node-version=${process.versions.node}`);
  console.log(`packages=${JSON.stringify(packages)}`);
}

export { hasVersionBump };
