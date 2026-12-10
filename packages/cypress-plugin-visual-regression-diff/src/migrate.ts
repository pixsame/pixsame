import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import readline from 'readline';
import { detect, resolveCommand } from 'package-manager-detector';
import type { Agent } from 'package-manager-detector';
import { METADATA_KEY } from './constants';

export const OLD_PACKAGE_NAME =
  '@frsource/cypress-plugin-visual-regression-diff';
export const NEW_PACKAGE_NAME =
  '@pixsame/cypress-plugin-visual-regression-diff';
export const NEW_PACKAGE_RANGE = '^1.0.0';
const REPO_URL =
  'https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff';
const README_URL = `https://www.npmjs.com/package/${OLD_PACKAGE_NAME}`;
/** The first major the new package continues from; older projects need more than a rename. */
const CURRENT_MAJOR = 4;
const MIN_CYPRESS_MAJOR = 13;

const DEPENDENCY_FIELDS = [
  'dependencies',
  'devDependencies',
  'optionalDependencies',
  'peerDependencies',
] as const;
const SOURCE_EXTENSIONS = /\.(?:[cm]?[jt]sx?|json|jsonc)$/;
// 3.x wrote `name #0.png`; the last ` #n` is the counter, a title may hold others
const BASELINE_3X = /^(.+) #(\d+)((?:\.actual|\.diff)?\.png)$/i;
// the tEXt chunk every image written by the plugin carries
const PLUGIN_STAMP = Buffer.from(`tEXt${METADATA_KEY}\0`, 'latin1');
// as an object key, or as the env key in any position; group 3 is a plain string value
const IMAGES_DIR =
  /(pluginVisualRegressionImagesDir|(?<![\w$.])imagesDir(?=["']?\s*:))(?:["']?\s*[:=,]\s*(["'])([^"'`]*)\2)?/;
const PLUGIN_ENV_KEY = /pluginVisualRegression[A-Z]\w*/;
const NEVER_WALKED = new Set(['node_modules', '.git', '.yarn']);
const SKIPPED_DIRECTORIES = new Set([
  ...NEVER_WALKED,
  'dist',
  'build',
  'coverage',
  'screenshots',
  'videos',
]);
export type PackageManager = Agent;

export interface FileEdit {
  file: string;
  replacements: number;
  content: string;
}

interface Rename {
  from: string;
  to: string;
}

interface BaselinePlan {
  renames: Rename[];
  /** Left alone because the new name is taken. */
  kept: Rename[];
}

interface Mention {
  file: string;
  line: number;
  text: string;
}

interface Usage {
  file: string;
  version: string;
  major: number | undefined;
}

interface CypressVersion {
  version: string;
  installed: boolean;
}

interface LegacyFindings {
  cwd: string;
  /** package.json files on a version older than 4. */
  old: Usage[];
  baselines: BaselinePlan;
  imagesDir: Mention[];
  envKeys: Mention[];
  cypress: CypressVersion | undefined;
}

export interface Io {
  stdout: (line: string) => void;
  stderr: (line: string) => void;
  isInteractive: boolean;
  confirm: (question: string) => Promise<boolean>;
  install: (pm: PackageManager, cwd: string) => number;
}

// Not followed by a word character or `-`, so `…-diff-foo` is left alone.
const oldNameRegex = () =>
  new RegExp(`${OLD_PACKAGE_NAME.replace(/[/-]/g, '\\$&')}(?![\\w-])`, 'g');

export async function detectPackageManager(
  cwd: string,
): Promise<PackageManager> {
  return (await detect({ cwd }))?.agent ?? 'npm';
}

function* walk(dir: string, skipped: Set<string>): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipped.has(entry.name)) {
        yield* walk(path.join(dir, entry.name), skipped);
      }
    } else if (entry.isFile()) {
      yield path.join(dir, entry.name);
    }
  }
}

function indentOf(json: string) {
  return /^([ \t]+)"/m.exec(json)?.[1] ?? 2;
}

function sortKeys(record: Record<string, string>) {
  return Object.fromEntries(
    Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

function migratePackageJson(source: string): FileEdit['content'] | null {
  let pkg: Record<string, unknown>;
  try {
    pkg = JSON.parse(source);
  } catch {
    return null;
  }

  let changed = false;
  for (const field of DEPENDENCY_FIELDS) {
    const deps = pkg[field] as Record<string, string> | undefined;
    if (!deps || !(OLD_PACKAGE_NAME in deps)) continue;
    // Keep an existing new-name entry; the old one only duplicates it.
    const others = Object.entries(deps).filter(([n]) => n !== OLD_PACKAGE_NAME);
    pkg[field] = sortKeys({
      [NEW_PACKAGE_NAME]: NEW_PACKAGE_RANGE,
      ...Object.fromEntries(others),
    });
    changed = true;
  }
  if (!changed) return null;

  const eol = source.endsWith('\n') ? '\n' : '';
  return JSON.stringify(pkg, null, indentOf(source)) + eol;
}

function* sourceFiles(cwd: string) {
  for (const file of walk(cwd, SKIPPED_DIRECTORIES)) {
    if (SOURCE_EXTENSIONS.test(file)) yield file;
  }
}

/** Reads the tree below `cwd` and returns the edits, writes nothing. */
export function planMigration(cwd: string): FileEdit[] {
  const edits: FileEdit[] = [];
  for (const file of sourceFiles(cwd)) {
    const source = fs.readFileSync(file, 'utf8');
    if (!source.includes(OLD_PACKAGE_NAME)) continue;

    const replacements = (source.match(oldNameRegex()) ?? []).length;
    if (!replacements) continue;

    const content =
      path.basename(file) === 'package.json'
        ? migratePackageJson(source)
        : source.replace(oldNameRegex(), NEW_PACKAGE_NAME);
    if (content === null || content === source) continue;

    edits.push({ file, replacements, content });
  }
  return edits;
}

/** Baselines go first: a failure then leaves the old name in place for the next run. */
export function applyMigration(edits: FileEdit[], renames: Rename[] = []) {
  for (const { from, to } of renames) fs.renameSync(from, to);
  for (const { file, content } of edits) fs.writeFileSync(file, content);
}

/** Images the plugin wrote under their 3.x names; writes nothing. */
function planBaselineRenames(cwd: string): BaselinePlan {
  const plan: BaselinePlan = { renames: [], kept: [] };
  const stamps = new Map<string, boolean>();
  const isStamped = (file: string) => {
    if (!stamps.has(file)) {
      stamps.set(
        file,
        fs.existsSync(file) && fs.readFileSync(file).includes(PLUGIN_STAMP),
      );
    }
    return stamps.get(file);
  };

  for (const file of walk(cwd, NEVER_WALKED)) {
    const match = BASELINE_3X.exec(path.basename(file));
    if (!match) continue;
    const [, name, counter, suffix] = match;
    const dir = path.dirname(file);
    // a failed 3.x run leaves an unstamped `.actual` next to its baseline
    const sibling = path.join(dir, `${name} #${counter}.png`);
    if (!isStamped(file) && !isStamped(sibling)) continue;

    const to = path.join(dir, `${name}_#${counter}${suffix}`);
    (fs.existsSync(to) ? plan.kept : plan.renames).push({ from: file, to });
  }
  return plan;
}

function findMentions(cwd: string, pattern: RegExp): Mention[] {
  const mentions: Mention[] = [];
  for (const file of sourceFiles(cwd)) {
    fs.readFileSync(file, 'utf8')
      .split('\n')
      .forEach((text, index) => {
        if (pattern.test(text)) mentions.push({ file, line: index + 1, text });
      });
  }
  return mentions;
}

/** The version of `name` installed for `dir`, looked up like Node does. */
function installedVersion(dir: string, name: string): string | undefined {
  for (let at = path.resolve(dir); ; at = path.dirname(at)) {
    const manifest = path.join(at, 'node_modules', name, 'package.json');
    try {
      return JSON.parse(fs.readFileSync(manifest, 'utf8')).version;
    } catch {
      if (path.dirname(at) === at) return undefined;
    }
  }
}

function declaredRange(dir: string, name: string): string | undefined {
  let pkg: Record<string, Record<string, unknown> | undefined>;
  try {
    pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  } catch {
    return undefined;
  }
  for (const field of DEPENDENCY_FIELDS) {
    const range = pkg[field]?.[name];
    if (typeof range === 'string') return range;
  }
  return undefined;
}

/** The lowest major a version or range allows; undefined for tags, URLs and `*`. */
function majorOf(range: string): number | undefined {
  const spec = range.startsWith('npm:')
    ? range.slice(range.lastIndexOf('@') + 1)
    : range;
  const majors = spec
    .split('||')
    .map((part) => /^\s*[v^~<>=\s]*(\d+)/.exec(part)?.[1])
    .filter((major) => major !== undefined)
    .map(Number);
  return majors.length ? Math.min(...majors) : undefined;
}

/** One entry per package.json that depends on the old package. */
function usedVersions(edits: FileEdit[]): Usage[] {
  const usages: Usage[] = [];
  for (const { file } of edits) {
    if (path.basename(file) !== 'package.json') continue;
    const dir = path.dirname(file);
    const version =
      installedVersion(dir, OLD_PACKAGE_NAME) ??
      declaredRange(dir, OLD_PACKAGE_NAME);
    if (version) usages.push({ file, version, major: majorOf(version) });
  }
  return usages;
}

function cypressVersion(dir: string): CypressVersion | undefined {
  const installed = installedVersion(dir, 'cypress');
  if (installed) return { version: installed, installed: true };
  const declared = declaredRange(dir, 'cypress');
  return declared ? { version: declared, installed: false } : undefined;
}

const isTooOld = ({ version }: CypressVersion) =>
  (majorOf(version) ?? MIN_CYPRESS_MAJOR) < MIN_CYPRESS_MAJOR;

const describeCypress = ({ version, installed }: CypressVersion) =>
  `${installed ? 'has' : 'declares'} ${version}`;

const plural = (count: number, noun: string) =>
  `${count} ${noun}${count === 1 ? '' : 's'}`;

function imagesPathFor(text: string) {
  const [, key, , value = '<value>'] = IMAGES_DIR.exec(text) ?? [];
  const option = key?.startsWith('plugin')
    ? 'pluginVisualRegressionImagesPath'
    : 'imagesPath';
  return `${option}: '{spec_path}/${value}'`;
}

function legacyReport({
  cwd,
  old,
  baselines: { renames, kept },
  imagesDir,
  envKeys,
  cypress,
}: LegacyFindings) {
  const rel = (file: string) => path.relative(cwd, file);
  const found = old.length
    ? `Found ${old.length === 1 ? 'a version' : 'versions'} older than 4: ${old
        .map(({ file, version }) => `${version} (${rel(file)})`)
        .join(', ')}.`
    : 'Found baseline files that still have the names 3.x gave them.';
  const renameLines = renames.length
    ? [
        `   ${plural(renames.length, 'baseline file')} will be renamed:`,
        ...renames.map(({ from, to }) => `  • ${rel(from)} → ${rel(to)}`),
      ]
    : [];
  const keptLines = kept.map(
    ({ from, to }) => `  • ${rel(from)} is kept: ${rel(to)} exists`,
  );
  const cypressLine = cypress
    ? `This project ${describeCypress(cypress)}.`
    : 'Cypress was not found here, so check its version yourself.';

  return [
    '',
    found,
    `${NEW_PACKAGE_NAME} continues from 4.x, which changed these things since 3.x:`,
    '',
    '1. Baseline file names: "name #0.png" became "name_#0.png".',
    ...renameLines,
    ...keptLines,
    ...(renames.length || kept.length
      ? []
      : ['   No baseline file with the old name was found.']),
    '   4.x also writes each baseline again on its first passing run, so expect all of them to show as modified in git.',
    '',
    '2. The imagesDir option was removed. Use imagesPath.',
    imagesDir.length
      ? '   This tool does not edit them, so change these yourself:'
      : '   No use of it was found.',
    ...imagesDir.map(
      ({ file, line, text }) =>
        `  • ${rel(file)}:${line}  ${imagesPathFor(text)}`,
    ),
    '',
    `3. Cypress ${MIN_CYPRESS_MAJOR} or newer is required. ${cypressLine}`,
    '',
    '4. On Cypress 15.10 or newer, plugin options are read from `expose` and no longer from `env`.',
    `   Move every pluginVisualRegression* key from \`env\`, cypress.env.json and --env to \`expose\`: ${REPO_URL}/MIGRATION.md`,
    ...(envKeys.length ? ['   These lines set such keys:'] : []),
    ...envKeys.map(({ file, line }) => `  • ${rel(file)}:${line}`),
    ...(old.some(({ major }) => major !== undefined && major < 3)
      ? [
          '',
          `Versions before 3 changed more than this tool handles: read the 3.0.0 notes in ${REPO_URL}/CHANGELOG.md`,
        ]
      : []),
    '',
  ].join('\n');
}

function doneMessage(edits: number, renames: number) {
  const renamed = plural(renames, 'baseline file');
  if (!edits) return `\n✔ Renamed ${renamed}.`;
  return `\n✔ Updated ${plural(edits, 'file')}${
    renames ? ` and renamed ${renamed}` : ''
  }. Review the changes with \`git status\` and \`git diff\`.`;
}

const HELP = `Usage: cypress-plugin-visual-regression-diff migrate [options]

Migration tool from ${OLD_PACKAGE_NAME}
to ${NEW_PACKAGE_NAME}: renames the dependency in package.json,
updates imports and type references, then reinstalls.

Baseline files that 3.x or older wrote are renamed to the names 4.0 introduced
("name #0.png" to "name_#0.png"). For a project on 3.x or older the command also
reports where it uses the removed imagesDir option, where it sets plugin options
that Cypress 15.10 reads from "expose", and stops if its Cypress is older than 13.

Options:
  --dry-run       Only list the files that would change
  --yes, -y       Do not ask for confirmation (required without a terminal)
  --no-install    Do not run the package manager afterwards
  --cwd <dir>     Project directory (default: current directory)
  --help, -h      Show this help
`;

export async function main(argv: string[], io: Io = defaultIo()) {
  const [command, ...rest] = argv;
  const wantsHelp =
    !command ||
    ['--help', '-h'].includes(command) ||
    rest.includes('--help') ||
    rest.includes('-h');
  if (command !== 'migrate' && !wantsHelp) {
    io.stderr(`Unknown command: ${command}\n\n${HELP}`);
    return 1;
  }
  if (wantsHelp) {
    io.stdout(HELP);
    return 0;
  }

  const dryRun = rest.includes('--dry-run');
  const yes = rest.includes('--yes') || rest.includes('-y');
  const install = !rest.includes('--no-install');
  const cwdFlag = rest.indexOf('--cwd');
  const cwd = path.resolve(cwdFlag === -1 ? '.' : (rest[cwdFlag + 1] ?? ''));
  if (!fs.existsSync(cwd) || !fs.statSync(cwd).isDirectory()) {
    io.stderr(`Not a directory: ${cwd}`);
    return 1;
  }

  const edits = planMigration(cwd);
  const baselines = planBaselineRenames(cwd);
  const staleBaselines = baselines.renames.length + baselines.kept.length;
  if (!edits.length && !staleBaselines) {
    io.stdout(`Nothing to migrate: no reference to ${OLD_PACKAGE_NAME} found.`);
    return 0;
  }

  io.stdout(`Migration tool: ${OLD_PACKAGE_NAME} → ${NEW_PACKAGE_NAME}`);
  if (edits.length) {
    io.stdout(
      `\nFound usages of ${OLD_PACKAGE_NAME} in these files, they will be updated by the migration (number of occurrences in parentheses):\n`,
    );
  }
  for (const { file, replacements } of edits) {
    io.stdout(`  • ${path.relative(cwd, file)} (${replacements})`);
  }

  const usages = usedVersions(edits);
  const old = usages.filter(
    ({ major }) => major !== undefined && major < CURRENT_MAJOR,
  );
  const unknown = usages.filter(({ major }) => major === undefined);
  const isLegacy = old.length > 0 || staleBaselines > 0;
  const imagesDir = isLegacy ? findMentions(cwd, IMAGES_DIR) : [];
  const cypressDirs = old.length
    ? old.map(({ file }) => path.dirname(file))
    : [cwd];
  const cypressVersions = cypressDirs
    .map(cypressVersion)
    .filter((found) => found !== undefined);
  const outdatedCypress = old.length
    ? cypressVersions.find(isTooOld)
    : undefined;

  if (isLegacy) {
    io.stdout(
      legacyReport({
        cwd,
        old,
        baselines,
        imagesDir,
        envKeys: findMentions(cwd, PLUGIN_ENV_KEY),
        cypress: outdatedCypress ?? cypressVersions[0],
      }),
    );
  } else if (unknown.length) {
    const { version, file } = unknown[0];
    io.stdout(
      `\nCould not tell the version from "${version}" (${path.relative(cwd, file)}). If this project is on 3.x or older, 4.0 also removed the imagesDir option and needs Cypress ${MIN_CYPRESS_MAJOR} or newer: see "From 3.x or older" in ${README_URL}`,
    );
  }
  if (outdatedCypress) {
    io.stderr(
      `\n${NEW_PACKAGE_NAME} needs Cypress ${MIN_CYPRESS_MAJOR} or newer and this project ${describeCypress(outdatedCypress)}. Upgrade Cypress first, then run this again. Nothing was written.`,
    );
    return 1;
  }
  if (dryRun) {
    io.stdout('\nDry run, nothing was written.');
    return 0;
  }

  if (!yes) {
    if (!io.isInteractive) {
      io.stderr(
        '\nNo terminal to ask for confirmation, nothing was written. Re-run with --yes to apply.',
      );
      return 1;
    }
    if (!(await io.confirm('\nApply these changes? (y/N) '))) {
      io.stdout('Aborted, nothing was written.');
      return 1;
    }
  }

  try {
    applyMigration(edits, baselines.renames);
  } catch (error) {
    io.stderr(
      `\nStopped: ${error instanceof Error ? error.message : error}\nSome files were already changed, see \`git status\`. Fix the cause and run this again to finish.`,
    );
    return 1;
  }
  io.stdout(doneMessage(edits.length, baselines.renames.length));
  const leftovers = [
    imagesDir.length &&
      `${plural(imagesDir.length, 'use')} of imagesDir to replace`,
    baselines.kept.length &&
      `${plural(baselines.kept.length, 'baseline file')} kept under ${baselines.kept.length === 1 ? 'its old name' : 'their old names'}`,
  ].filter(Boolean);
  if (leftovers.length) {
    io.stdout(`Still to do by hand (listed above): ${leftovers.join(', ')}.`);
  }

  if (!install || !edits.length) return 0;
  if (!install) return 0;
  const pm = await detectPackageManager(cwd);
  io.stdout(`\nRunning \`${pm} install\` to refresh the lockfile…\n`);
  const status = io.install(pm, cwd);
  if (status !== 0) {
    io.stderr(`\`${pm} install\` failed (exit ${status}). Run it yourself.`);
    return 1;
  }
  return 0;
}

/* c8 ignore start */
/* eslint-disable no-console */
function defaultIo(): Io {
  return {
    stdout: (line) => console.log(line),
    stderr: (line) => console.error(line),
    isInteractive: !!process.stdin.isTTY && !process.env.CI,
    confirm: (question) =>
      new Promise((resolve) => {
        const rl = readline.createInterface({
          input: process.stdin,
          output: process.stdout,
        });
        rl.question(question, (answer) => {
          rl.close();
          resolve(/^y(es)?$/i.test(answer.trim()));
        });
      }),
    install: (pm, cwd) => {
      const resolved = resolveCommand(pm, 'install', []);
      if (!resolved) return 1;
      const { command, args } = resolved;
      return (
        spawnSync(command, args, {
          cwd,
          stdio: 'inherit',
          shell: process.platform === 'win32',
        }).status ?? 1
      );
    },
  };
}
/* c8 ignore stop */
