#!/usr/bin/env node
/**
 * Publishes every public workspace package whose version is not on npm yet.
 *
 * Stable mode (CI on `main`, after release-please cut a release) publishes the
 * versions committed in `package.json` under `latest`.
 *
 * Beta mode (`--beta <n>`, the manually dispatched "Beta release" workflow)
 * rewrites every public package's version to `X.Y.Z-beta.<n>` in the working
 * tree, without committing anything, and publishes under `beta`.
 *
 * Canary mode (`--canary`, CI on every push to `main` that is not a release)
 * does the same with `X.Y.Z-canary-<YYYYMMDD>-<8 random base36 chars>`, e.g.
 * `4.2.0-canary-20260930-7cjnd4t5`, and publishes under `canary`. The date
 * and the random part are generated once per run and shared by every package.
 *
 * A package whose committed version is itself a prerelease (a release-please
 * `release-as` of `2.0.0-beta.1`) is published as that version in stable mode,
 * under `beta`. In canary mode its prerelease part is dropped, so it gets
 * `2.0.0-canary-<YYYYMMDD>-<random>`; `--beta` refuses such a package. The
 * dist-tag is derived from the version, not from configuration, so a stable
 * run can never land on `canary` and a prerelease run can never land on
 * `latest`. A prerelease with an unknown channel is refused.
 *
 * Usage (from the repository root, after `pnpm build`):
 *   node scripts/publish.mjs                 # stable versions -> latest
 *   node scripts/publish.mjs --beta 2        # X.Y.Z-beta.2 -> beta
 *   node scripts/publish.mjs --canary        # X.Y.Z-canary-YYYYMMDD-xxxxxxxx -> canary
 *   node scripts/publish.mjs --dry-run       # only print what would be published
 *
 * `--packages <a,b>` limits the run to the named packages (the `@pixsame/`
 * scope may be left out); without it every public package is published. In a
 * prerelease run the versions of all packages are still rewritten, because a
 * selected package's `workspace:` ranges resolve to its siblings' versions, and
 * the run is refused when a selected package depends on a sibling that is
 * neither selected nor on npm at that version.
 *
 * A version the registry already holds is skipped with a message, never an
 * error. That covers a version that is staged but not yet approved: `npm view`
 * does not show it, so it is only found out when the registry rejects the
 * publish.
 */

/* global process, console */
/* eslint-disable no-console */

import { execFileSync, spawnSync } from 'child_process';
import { randomBytes } from 'crypto';
import { appendFileSync, readFileSync } from 'fs';
import { join } from 'path';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const canary = args.includes('--canary');
const betaFlag = args.indexOf('--beta');
const beta = betaFlag === -1 ? null : args[betaFlag + 1];

if (betaFlag !== -1 && !/^\d+$/.test(beta ?? '')) {
  console.error(
    `--beta expects a non-negative integer (the N in X.Y.Z-beta.N), got ${JSON.stringify(beta ?? '')}`,
  );
  process.exit(1);
}

const packagesFlag = args.indexOf('--packages');
// null = every public package.
const selection =
  packagesFlag === -1
    ? null
    : (args[packagesFlag + 1] ?? '')
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean);

if (canary && beta !== null) {
  console.error('--beta and --canary are mutually exclusive');
  process.exit(1);
}

const canarySuffix = () => {
  const date = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  const random = randomBytes(8)
    .readBigUInt64BE()
    .toString(36)
    .padStart(8, '0')
    .slice(-8);
  return `canary-${date}-${random}`;
};

// `-beta.N` or `-canary-YYYYMMDD-xxxxxxxx`; null for a stable run.
const prerelease =
  beta !== null ? `beta.${beta}` : canary ? canarySuffix() : null;

const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    ...opts,
  });

let packages = JSON.parse(
  run('pnpm', ['-r', 'ls', '--json', '--depth', '-1']),
).filter((pkg) => pkg.name && pkg.version && !pkg.private);

// Checked before any version is rewritten.
let selected = null;
if (selection?.length) {
  const find = (wanted) =>
    packages.find(
      ({ name }) => name === wanted || name === `@pixsame/${wanted}`,
    );
  const unknown = selection.filter((wanted) => !find(wanted));
  if (unknown.length) {
    console.error(
      `--packages: no public package named ${unknown.join(', ')}; available: ${packages
        .map(({ name }) => name)
        .join(', ')}`,
    );
    process.exit(1);
  }
  selected = new Set(selection.map((wanted) => find(wanted).name));
}

if (prerelease !== null) {
  // A canary is built from whatever is committed on `main`, and a package can
  // sit on a beta there (release-please cut `2.0.0-beta.1`, say) until its
  // stable release. Its canary is then `2.0.0-canary-...`, taken from the
  // version without the prerelease part. `--beta` stays strict: stacking
  // `-beta.N` on a committed prerelease would give a confusing version.
  const prereleases = canary
    ? []
    : packages.filter(({ version }) => version.includes('-'));
  if (prereleases.length) {
    console.error(
      `--beta needs stable versions in package.json, but found: ${prereleases
        .map(({ name, version }) => `${name}@${version}`)
        .join(', ')}`,
    );
    process.exit(1);
  }
  // Rewrite every sibling before publishing anything: `pnpm publish` resolves
  // `workspace:` ranges from the sibling's package.json at publish time.
  packages = packages.map((pkg) => {
    const version = `${pkg.version.split('-')[0]}-${prerelease}`;
    console.log(`version ${pkg.name} ${pkg.version} -> ${version}`);
    run('npm', ['pkg', 'set', `version=${version}`], { cwd: pkg.path });
    return { ...pkg, version };
  });
}

const allPackages = packages;
if (selected) packages = allPackages.filter(({ name }) => selected.has(name));

const isPublished = (name, version) => {
  try {
    const args = ['view', `${name}@${version}`, 'version'];
    return (
      run('npm', args, { stdio: ['ignore', 'pipe', 'ignore'] }).trim() ===
      version
    );
  } catch {
    // `npm view` exits non-zero when the package or the version does not exist.
    return false;
  }
};

const distTag = (version) => {
  if (!version.includes('-')) return 'latest';
  if (/-beta\.\d+$/.test(version)) return 'beta';
  if (/-canary-\d{8}-[0-9a-z]{8}$/.test(version)) return 'canary';
  console.error(
    `${version} is a prerelease of an unknown channel; only -beta.N (beta dist-tag) and -canary-YYYYMMDD-xxxxxxxx (canary dist-tag) are published`,
  );
  process.exit(1);
};

// A selected package must not ship pointing at a sibling version nobody can
// install.
if (selected) {
  const dangling = [];
  for (const { name, path } of packages) {
    const manifest = JSON.parse(readFileSync(join(path, 'package.json')));
    const deps = {
      ...manifest.dependencies,
      ...manifest.optionalDependencies,
      ...manifest.peerDependencies,
    };
    for (const sibling of allPackages) {
      if (
        deps[sibling.name]?.startsWith('workspace:') &&
        !selected.has(sibling.name) &&
        !isPublished(sibling.name, sibling.version)
      ) {
        dangling.push(`${name} -> ${sibling.name}@${sibling.version}`);
      }
    }
  }
  if (dangling.length) {
    console.error(
      `--packages leaves out siblings that are not on npm at the version the selected packages depend on: ${dangling.join(
        ', ',
      )}. Add them to --packages.`,
    );
    process.exit(1);
  }
}

// npm: "You cannot publish over the previously published versions: X" (403),
// or "Cannot publish over previously staged version X" (409).
const alreadyThere =
  /cannot publish over (the )?previously (published|staged) version/i;

const published = [];
const skipped = [];
for (const { name, version, path } of packages) {
  const spec = `${name}@${version}`;
  if (isPublished(name, version)) {
    console.log(`skip    ${spec} (already on npm)`);
    skipped.push({ name, version, reason: 'already on npm' });
    continue;
  }
  const tag = distTag(version);
  const args = [
    'publish',
    '--tag',
    tag,
    '--no-git-checks',
    ...(dryRun ? ['--dry-run'] : []),
  ];
  console.log(`publish ${spec} --tag ${tag}${dryRun ? ' (dry run)' : ''}`);
  // Captured rather than inherited, to read the registry's answer on failure.
  const result = spawnSync('pnpm', args, { cwd: path, encoding: 'utf8' });
  process.stdout.write(result.stdout ?? '');
  process.stderr.write(result.stderr ?? '');
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const output = `${result.stdout}${result.stderr}`;
    if (!alreadyThere.test(output)) process.exit(result.status ?? 1);
    const reason = /previously staged/i.test(output)
      ? 'already staged on npm, waiting for approval'
      : 'already on npm';
    console.log(`skip    ${spec} (${reason})`);
    skipped.push({ name, version, reason });
    continue;
  }
  published.push({ name, version, tag });
}

console.log(
  published.length
    ? `published ${published.length} package(s)`
    : 'nothing to publish',
);

if (process.env.GITHUB_STEP_SUMMARY) {
  const rows = published.length
    ? published.map(
        ({ name, version, tag }) => `| ${name} | ${version} | ${tag} |`,
      )
    : ['| _nothing to publish_ | | |'];
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    [
      `## Published${dryRun ? ' (dry run)' : ''}`,
      '',
      '| Package | Version | dist-tag |',
      '| --- | --- | --- |',
      ...rows,
      '',
      ...(skipped.length
        ? [
            '## Skipped',
            '',
            '| Package | Version | Reason |',
            '| --- | --- | --- |',
            ...skipped.map(
              ({ name, version, reason }) =>
                `| ${name} | ${version} | ${reason} |`,
            ),
            '',
          ]
        : []),
    ].join('\n'),
  );
}
