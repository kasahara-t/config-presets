import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { entriesSync as tarEntries } from 'tar';
import { z } from 'zod';

const PACKED_MANIFEST_PATH = 'package/package.json';

const sourceManifest = z.object({
  exports: z.record(z.string(), z.string()),
  name: z.string(),
  version: z.string(),
});

type SourceManifest = z.infer<typeof sourceManifest>;

const verifyFiles = (exports: SourceManifest['exports'], files: string[]): void => {
  const expected = Object.values(exports).map((target) => target.replace(/^\.\//u, 'package/'));
  assert.deepEqual(files.toSorted(), [PACKED_MANIFEST_PATH, ...expected].sort());
};

const scanForSecrets = (files: Uint8Array[]) => {
  childProcess.execFileSync(
    'betterleaks',
    ['stdin', '--redact', '--analyze=false', '--validate=false'],
    {
      input: Buffer.concat(files),
      stdio: ['pipe', 'inherit', 'inherit'],
    },
  );
};

const verifyManifest = (
  file: string,
  source: Pick<SourceManifest, 'name' | 'version'>,
  packed: unknown,
): void => {
  const expected = z.object({
    name: z.literal(source.name),
    publishConfig: z.object({
      access: z.literal('public'),
      registry: z.literal('https://registry.npmjs.org/'),
    }),
    scripts: z
      .object({
        install: z.null().optional(),
        postinstall: z.null().optional(),
        preinstall: z.null().optional(),
      })
      .nullish(),
    version: z.literal(source.version),
  });

  const result = expected.safeParse(packed);
  if (!result.success) {
    const [issue] = result.error.issues;
    throw new Error(`${file}: invalid ${issue.path.join('.') || 'package.json'}`);
  }
};

const verifyIntegrity = (archive: string, contents: Buffer, report: unknown): void => {
  const expected = `sha512-${crypto.hash('sha512', contents, 'base64')}`;
  const results = z.record(z.string(), z.object({ integrity: z.string() })).parse(report);
  assert.deepEqual(
    Object.values(results),
    [{ integrity: expected }],
    `${archive}: npm dry-run integrity mismatch`,
  );
};

if (import.meta.main) {
  const { ARCHIVE_DIR } = process.env;
  const [, , ...packagePaths] = process.argv;
  assert(ARCHIVE_DIR && packagePaths.length, 'Expected ARCHIVE_DIR and package paths');

  fs.mkdirSync(ARCHIVE_DIR);
  for (const directory of packagePaths) {
    const manifestPath = path.join(directory, 'package.json');
    const sourceJson = fs.readFileSync(manifestPath, 'utf8');
    const source = sourceManifest.parse(JSON.parse(sourceJson));

    const archivePath = path.resolve(ARCHIVE_DIR, `${path.basename(directory)}.tgz`);
    childProcess.execFileSync('pnpm', ['--dir', directory, 'pack', '--out', archivePath], {
      stdio: 'inherit',
    });

    const archive = fs.readFileSync(archivePath);
    const entries = Array.from(tarEntries(archive), (entry) => ({
      bytes: entry.bytes(),
      path: entry.path,
    }));
    const manifest = entries.find((entry) => entry.path === PACKED_MANIFEST_PATH);
    assert(manifest, `${archivePath}: missing ${PACKED_MANIFEST_PATH}`);

    const paths = entries.map((entry) => entry.path);
    verifyFiles(source.exports, paths);
    scanForSecrets(entries.map((entry) => entry.bytes));

    const packedJson = Buffer.from(manifest.bytes).toString('utf8');
    verifyManifest(manifestPath, source, JSON.parse(packedJson));

    const dryRunFlags = ['--access=public', '--ignore-scripts', '--offline', '--dry-run', '--json'];
    const report = childProcess.execFileSync('npm', ['publish', archivePath, ...dryRunFlags], {
      encoding: 'utf8',
    });
    verifyIntegrity(archivePath, archive, JSON.parse(report));
  }
}

export { verifyFiles, verifyIntegrity, verifyManifest };
