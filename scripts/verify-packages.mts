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
  license: z.literal('MIT'),
  name: z.string(),
  version: z.string(),
});

type SourceManifest = z.infer<typeof sourceManifest>;

const selectedPackages = z.array(z.string().regex(/^[a-z0-9][a-z0-9._-]*$/iu)).nonempty();

const targetDirectories = (args: string[]): string[] => {
  const [option, selection, ...extra] = args;
  if (option !== '--selected') {
    assert(args.length, 'Expected package paths');
    return args;
  }

  assert(selection && !extra.length, 'Expected one JSON array after --selected');
  const packages = selectedPackages.parse(JSON.parse(selection));
  return packages.map((directory) => path.join('packages', directory));
};

const verifyFiles = (exports: SourceManifest['exports'], files: string[]): void => {
  const expected = Object.values(exports).map((target) => target.replace(/^\.\//u, 'package/'));
  assert.deepEqual(files.toSorted(), [PACKED_MANIFEST_PATH, 'package/LICENSE', ...expected].sort());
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

const verifyManifest = (file: string, source: SourceManifest, packedJson: string): void => {
  const expected = sourceManifest.extend({
    name: z.literal(source.name),
    publishConfig: z.strictObject({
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

  const result = expected.safeParse(JSON.parse(packedJson));
  if (!result.success) {
    const [issue] = result.error.issues;
    throw new Error(`${file}: invalid ${issue.path.join('.') || 'package.json'}`);
  }
  assert.deepEqual(result.data.exports, source.exports, `${file}: invalid exports`);
};

const dryRunReport = z.record(z.string(), z.object({ integrity: z.string() }));

const verifyIntegrity = (archive: string, contents: Buffer, report: string): void => {
  const expected = `sha512-${crypto.hash('sha512', contents, 'base64')}`;
  const results = dryRunReport.parse(JSON.parse(report));
  assert.deepEqual(
    Object.values(results),
    [{ integrity: expected }],
    `${archive}: npm dry-run integrity mismatch`,
  );
};

if (import.meta.main) {
  const { ARCHIVE_DIR = 'tarballs' } = process.env;
  const [, , ...args] = process.argv;
  const packagePaths = targetDirectories(args);

  fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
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
    verifyManifest(manifestPath, source, packedJson);

    const dryRunFlags = ['--access=public', '--ignore-scripts', '--offline', '--dry-run', '--json'];
    const report = childProcess.execFileSync(
      'npm',
      ['stage', 'publish', archivePath, ...dryRunFlags],
      { encoding: 'utf8' },
    );
    verifyIntegrity(archivePath, archive, report);
  }
}

export { targetDirectories, verifyFiles, verifyIntegrity, verifyManifest };
