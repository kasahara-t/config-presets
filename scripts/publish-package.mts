import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

import semver from 'semver';
import { z } from 'zod';

const stableVersion = z
  .string()
  .refine(
    (version) => semver.valid(version) === version && !semver.prerelease(version),
    'Expected a stable version (X.Y.Z)',
  );
const packageManifest = z.object({ name: z.string().nonempty(), version: stableVersion });
const npmMetadata = z.object({ version: stableVersion, versions: z.array(z.string()) });

const [, , archivePath] = process.argv;
assert(archivePath, 'Expected a package archive');

const archive = path.resolve(archivePath);
const manifest = execFileSync('tar', ['-xOzf', archive, 'package/package.json'], {
  encoding: 'utf8',
});
const { name, version } = packageManifest.parse(JSON.parse(manifest));

const metadata = execFileSync('npm', ['view', name, 'version', 'versions', '--json'], {
  encoding: 'utf8',
});
const { version: latest, versions } = npmMetadata.parse(JSON.parse(metadata));

if (versions.includes(version)) {
  console.log(`Skipping ${name}@${version} (already published).`);
} else if (semver.lte(version, latest)) {
  console.log(`Skipping ${name}@${version} (superseded).`);
} else {
  execFileSync('npm', ['stage', 'publish', archive, '--access', 'public', '--ignore-scripts'], {
    stdio: 'inherit',
  });
}
