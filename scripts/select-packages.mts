import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import semver from 'semver';
import { z } from 'zod';

const packageManifest = z.object({ name: z.string().nonempty(), version: z.string() });
type PackageManifest = z.infer<typeof packageManifest>;

const isStableVersion = (version: string): boolean =>
  semver.valid(version) === version && !semver.prerelease(version);

const hasVersionBump = (
  before: PackageManifest,
  after: PackageManifest,
  file = 'package.json',
): boolean => {
  assert.equal(
    after.name,
    before.name,
    `${file}: package name changed from ${before.name} to ${after.name}`,
  );

  const previous = before.version;
  const current = after.version;
  assert(isStableVersion(previous), `${file}: previous version must be stable (X.Y.Z)`);
  assert(isStableVersion(current), `${file}: current version must be stable (X.Y.Z)`);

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
};

if (import.meta.main) {
  const { BEFORE } = process.env;
  const [, , ...packagePaths] = process.argv;
  const packages: string[] = [];
  assert(BEFORE && packagePaths.length, 'Expected BEFORE and package paths');

  for (const packagePath of packagePaths) {
    const file = path.join(packagePath, 'package.json');
    const previousJson = childProcess.execFileSync('git', ['show', `${BEFORE}:${file}`], {
      encoding: 'utf8',
    });
    const previous = packageManifest.parse(JSON.parse(previousJson));
    const current = packageManifest.parse(JSON.parse(fs.readFileSync(file, 'utf8')));

    if (hasVersionBump(previous, current, file)) {
      packages.push(path.basename(packagePath));
    }
  }

  console.log(`node-version=${process.versions.node}`);
  console.log(`packages=${JSON.stringify(packages)}`);
}

export { hasVersionBump };
