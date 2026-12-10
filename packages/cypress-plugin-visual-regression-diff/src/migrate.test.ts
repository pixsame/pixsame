import { it, expect, describe, beforeEach, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import metaPngPkg from 'meta-png';
import { METADATA_KEY } from './constants';
import {
  main,
  planMigration,
  detectPackageManager,
  OLD_PACKAGE_NAME as OLD,
  NEW_PACKAGE_NAME as NEW,
  NEW_PACKAGE_RANGE,
  type Io,
} from './migrate';

let cwd: string;
const write = (file: string, content: string) => {
  const target = path.join(cwd, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
};
const read = (file: string) => fs.readFileSync(path.join(cwd, file), 'utf8');

const findEdit = (suffix: string) => {
  const edit = planMigration(cwd).find((e) => e.file.endsWith(suffix));
  if (!edit) throw new Error(`no edit planned for ${suffix}`);
  return edit;
};

const createIo = (overrides: Partial<Io> = {}) => {
  const out: string[] = [];
  const err: string[] = [];
  const io: Io = {
    stdout: (line) => out.push(line),
    stderr: (line) => err.push(line),
    isInteractive: false,
    confirm: vi.fn().mockResolvedValue(true),
    install: vi.fn().mockReturnValue(0),
    ...overrides,
  };
  return { io, out, err };
};

beforeEach(() => {
  cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'cpvrd-migrate-'));
  write(
    'package.json',
    JSON.stringify(
      {
        name: 'app',
        devDependencies: { zod: '^3.0.0', [OLD]: '^4.2.1', cypress: '^15.0.0' },
      },
      null,
      '\t',
    ) + '\n',
  );
  write('cypress.config.ts', `import { initPlugin } from '${OLD}/plugins';\n`);
  write('cypress/support/e2e.ts', `import '${OLD}';\n`);
  write('tsconfig.json', `{ "compilerOptions": { "types": ["${OLD}"] } }\n`);
});

describe('planMigration', () => {
  it('renames the dependency, sorts the keys and keeps the indent', () => {
    const pkgEdit = findEdit('package.json');
    const pkg = JSON.parse(pkgEdit.content);

    expect(Object.keys(pkg.devDependencies)).toEqual([
      '@pixsame/cypress-plugin-visual-regression-diff',
      'cypress',
      'zod',
    ]);
    expect(pkg.devDependencies[NEW]).toBe(NEW_PACKAGE_RANGE);
    expect(pkgEdit.content).toMatch(/^\{\n\t"name"/);
    expect(pkgEdit.content.endsWith('}\n')).toBe(true);
  });

  it('rewrites imports, subpaths and type references in source files', () => {
    const edits = planMigration(cwd);

    expect(edits.map((e) => path.relative(cwd, e.file)).sort()).toEqual([
      'cypress.config.ts',
      'cypress/support/e2e.ts',
      'package.json',
      'tsconfig.json',
    ]);
    expect(findEdit('config.ts').content).toBe(
      `import { initPlugin } from '${NEW}/plugins';\n`,
    );
  });

  it('does not write anything', () => {
    planMigration(cwd);
    expect(read('cypress/support/e2e.ts')).toContain(OLD);
  });

  it('leaves similarly named packages, node_modules and other files alone', () => {
    write('a.ts', `import '${OLD}-extra';\n`);
    write('node_modules/dep/index.js', `require('${OLD}');\n`);
    write('README.md', `npm i ${OLD}\n`);

    const files = planMigration(cwd).map((e) => path.relative(cwd, e.file));

    expect(files).not.toContain('a.ts');
    expect(files.some((f) => f.startsWith('node_modules'))).toBe(false);
    expect(files).not.toContain('README.md');
  });

  it('migrates every dependency field and nested package.json files', () => {
    write(
      'packages/b/package.json',
      JSON.stringify({
        dependencies: { [OLD]: '4.0.0' },
        peerDependencies: { [OLD]: '>=4' },
      }),
    );

    const edit = findEdit(path.join('packages', 'b', 'package.json'));

    expect(JSON.parse(edit.content)).toEqual({
      dependencies: { [NEW]: NEW_PACKAGE_RANGE },
      peerDependencies: { [NEW]: NEW_PACKAGE_RANGE },
    });
    expect(edit.content.endsWith('\n')).toBe(false);
  });

  it('keeps an existing new-name entry instead of overwriting it', () => {
    write(
      'package.json',
      JSON.stringify({ devDependencies: { [OLD]: '^4', [NEW]: '^1.2.0' } }),
    );

    const edit = findEdit('package.json');

    expect(JSON.parse(edit.content).devDependencies).toEqual({
      [NEW]: '^1.2.0',
    });
  });

  it('skips a package.json that only mentions the name outside dependencies or is invalid', () => {
    write('package.json', JSON.stringify({ description: `uses ${OLD}` }));
    write('packages/c/package.json', `{ "dependencies": ${OLD}`);

    const files = planMigration(cwd).map((e) => path.relative(cwd, e.file));

    expect(files).not.toContain('package.json');
    expect(files).not.toContain(path.join('packages', 'c', 'package.json'));
  });
});

describe('detectPackageManager', () => {
  it.each([
    ['pnpm-lock.yaml', 'pnpm'],
    ['yarn.lock', 'yarn'],
    ['bun.lock', 'bun'],
    ['package-lock.json', 'npm'],
  ])('maps %s to %s', async (lockfile, pm) => {
    write(lockfile, '');
    expect(await detectPackageManager(cwd)).toBe(pm);
  });

  it('prefers the packageManager field of package.json', async () => {
    write('package.json', JSON.stringify({ packageManager: 'pnpm@9.0.0' }));
    write('package-lock.json', '');
    expect(await detectPackageManager(cwd)).toBe('pnpm');
  });

  it('looks in parent directories and falls back to npm', async () => {
    write('yarn.lock', '');
    write('apps/web/.keep', '');
    expect(await detectPackageManager(path.join(cwd, 'apps', 'web'))).toBe(
      'yarn',
    );

    const lonely = fs.mkdtempSync(path.join(os.tmpdir(), 'cpvrd-lonely-'));
    expect(await detectPackageManager(lonely)).toBe('npm');
  });
});

describe('main', () => {
  it('prints help without a command and for --help', async () => {
    for (const argv of [[], ['--help'], ['migrate', '-h']]) {
      const { io, out } = createIo();
      expect(await main(argv, io)).toBe(0);
      expect(out.join('\n')).toContain('Usage:');
    }
  });

  it('fails on an unknown command', async () => {
    const { io, err } = createIo();
    expect(await main(['nope'], io)).toBe(1);
    expect(err.join('\n')).toContain('Unknown command: nope');
  });

  it('fails when --cwd is not a directory', async () => {
    const { io, err } = createIo();
    expect(
      await main(['migrate', '--cwd', path.join(cwd, 'missing')], io),
    ).toBe(1);
    expect(err.join('\n')).toContain('Not a directory');
  });

  it('has nothing to do in an unrelated project', async () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'cpvrd-empty-'));
    const { io, out } = createIo();
    expect(await main(['migrate', '--cwd', empty], io)).toBe(0);
    expect(out.join('\n')).toContain('Nothing to migrate');
  });

  it('lists the files and writes nothing on --dry-run', async () => {
    const { io, out } = createIo();

    expect(await main(['migrate', '--dry-run', '--cwd', cwd], io)).toBe(0);

    expect(out.join('\n')).toContain('Migration tool: ');
    expect(out.join('\n')).toContain(`Found usages of ${OLD} in these files`);
    expect(out.join('\n')).toContain('• cypress.config.ts (1)');
    expect(read('cypress.config.ts')).toContain(OLD);
    expect(io.install).not.toHaveBeenCalled();
  });

  it('refuses to write without a terminal unless --yes is given', async () => {
    const { io, err } = createIo({ isInteractive: false });

    expect(await main(['migrate', '--cwd', cwd], io)).toBe(1);

    expect(err.join('\n')).toContain('--yes');
    expect(read('cypress.config.ts')).toContain(OLD);
  });

  it('asks in a terminal and aborts on "no"', async () => {
    const { io } = createIo({
      isInteractive: true,
      confirm: vi.fn().mockResolvedValue(false),
    });

    expect(await main(['migrate', '--cwd', cwd], io)).toBe(1);

    expect(io.confirm).toHaveBeenCalledOnce();
    expect(read('cypress.config.ts')).toContain(OLD);
  });

  it('applies the changes after a "yes" and reinstalls with the detected package manager', async () => {
    write('pnpm-lock.yaml', '');
    const { io } = createIo({ isInteractive: true });

    expect(await main(['migrate', '--cwd', cwd], io)).toBe(0);

    expect(read('cypress.config.ts')).toContain(NEW);
    expect(read('cypress/support/e2e.ts')).not.toContain(OLD);
    expect(io.install).toHaveBeenCalledWith('pnpm', cwd);
  });

  it('applies with --yes and skips the install on --no-install', async () => {
    const { io } = createIo();

    expect(
      await main(['migrate', '--yes', '--no-install', '--cwd', cwd], io),
    ).toBe(0);

    expect(io.confirm).not.toHaveBeenCalled();
    expect(io.install).not.toHaveBeenCalled();
    expect(read('tsconfig.json')).toContain(NEW);
  });

  it('is idempotent', async () => {
    await main(
      ['migrate', '--yes', '--no-install', '--cwd', cwd],
      createIo().io,
    );
    const { io, out } = createIo();

    expect(await main(['migrate', '--yes', '--cwd', cwd], io)).toBe(0);

    expect(out.join('\n')).toContain('Nothing to migrate');
  });

  it('reports a failing install but keeps the edits', async () => {
    const { io, err } = createIo({ install: vi.fn().mockReturnValue(2) });

    expect(await main(['migrate', '--yes', '--cwd', cwd], io)).toBe(1);

    expect(err.join('\n')).toContain('npm install` failed (exit 2)');
    expect(read('cypress.config.ts')).toContain(NEW);
  });

  it('says nothing about 3.x when the project is on 4.x', async () => {
    write('snaps/home #0.png', 'a');
    const { io, out } = createIo();

    await main(['migrate', '--yes', '--no-install', '--cwd', cwd], io);

    expect(out.join('\n')).not.toContain('3.x');
    expect(fs.existsSync(path.join(cwd, 'snaps/home #0.png'))).toBe(true);
  });
});

describe('main, from 3.x', () => {
  const SNAPS = 'cypress/e2e/__image_snapshots__';
  const PIXEL = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  );
  // stamped the way 3.x stamped every baseline it wrote
  const baseline = (file: string) => {
    const target = path.join(cwd, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(
      target,
      metaPngPkg.addMetadata(new Uint8Array(PIXEL), METADATA_KEY, '1'),
    );
  };
  const exists = (file: string) => fs.existsSync(path.join(cwd, file));
  const manifest = (dir: string, deps: Record<string, string>) =>
    write(
      path.join(dir, 'package.json'),
      JSON.stringify({ devDependencies: deps }),
    );
  const installed = (dir: string, name: string, version: string) =>
    write(
      path.join(dir, 'node_modules', name, 'package.json'),
      JSON.stringify({ version }),
    );
  const project = (version: string, cypress: string) => {
    manifest('.', { [OLD]: `^${version}`, cypress: `^${cypress}` });
    installed('.', OLD, version);
    installed('.', 'cypress', cypress);
  };
  const run = async (...flags: string[]) => {
    const { io, out, err } = createIo();
    const code = await main(
      ['migrate', '--yes', '--no-install', '--cwd', cwd, ...flags],
      io,
    );
    return { code, out: out.join('\n'), err: err.join('\n'), io };
  };

  beforeEach(() => project('3.3.10', '13.6.0'));

  it('renames baselines to the file names 4.0 introduced', async () => {
    baseline(`${SNAPS}/home page #0.png`);
    write(`${SNAPS}/home page #0.actual.png`, 'b');
    baseline(`${SNAPS}/home page #1.diff.png`);
    baseline(`${SNAPS}/issue #12 fixed #0.png`);
    baseline(`${SNAPS}/logo.png`);

    const { code, out } = await run();

    expect(code).toBe(0);
    expect(fs.readdirSync(path.join(cwd, SNAPS)).sort()).toEqual([
      'home page_#0.actual.png',
      'home page_#0.png',
      'home page_#1.diff.png',
      'issue #12 fixed_#0.png',
      'logo.png',
    ]);
    expect(out).toContain('3.3.10 (package.json)');
    expect(out).toContain('4 baseline files will be renamed');
    expect(out).toContain('renamed 4 baseline files');
    expect(read('package.json')).toContain(NEW);
  });

  it('leaves images the plugin did not write, whatever their name', async () => {
    write('docs/Figure #2.png', PIXEL.toString('latin1'));
    write('docs/Figure #2.actual.png', 'x');

    const { out } = await run();

    expect(exists('docs/Figure #2.png')).toBe(true);
    expect(exists('docs/Figure #2.actual.png')).toBe(true);
    expect(out).toContain('No baseline file with the old name was found');
  });

  it('finds baselines in directories the source scan skips', async () => {
    baseline('src/videos/__image_snapshots__/player #0.png');
    baseline('dist/__image_snapshots__/a #0.png');
    baseline('node_modules/pkg/__image_snapshots__/a #0.png');

    await run();

    expect(exists('src/videos/__image_snapshots__/player_#0.png')).toBe(true);
    expect(exists('dist/__image_snapshots__/a_#0.png')).toBe(true);
    expect(exists('node_modules/pkg/__image_snapshots__/a #0.png')).toBe(true);
  });

  it('lists the renames and moves nothing on --dry-run', async () => {
    baseline('snaps/a #0.png');

    const { code, out } = await run('--dry-run');

    expect(code).toBe(0);
    expect(out).toContain(
      `${path.join('snaps', 'a #0.png')} → ${path.join('snaps', 'a_#0.png')}`,
    );
    expect(exists('snaps/a #0.png')).toBe(true);
    expect(read('package.json')).toContain(OLD);
  });

  it('moves nothing when the question is answered with "no"', async () => {
    baseline('snaps/a #0.png');
    const { io } = createIo({
      isInteractive: true,
      confirm: vi.fn().mockResolvedValue(false),
    });

    const code = await main(['migrate', '--cwd', cwd], io);

    expect(code).toBe(1);
    expect(exists('snaps/a #0.png')).toBe(true);
  });

  it('keeps a baseline whose new name is taken and says so at the end', async () => {
    baseline('snaps/a #0.png');
    write('snaps/a_#0.png', 'new');

    const { out } = await run();

    expect(exists('snaps/a #0.png')).toBe(true);
    expect(read('snaps/a_#0.png')).toBe('new');
    expect(out).not.toContain('will be renamed');
    expect(out).toContain(
      `${path.join('snaps', 'a #0.png')} is kept: ${path.join('snaps', 'a_#0.png')} exists`,
    );
    expect(out).toContain('Still to do by hand');
    expect(out).toContain('1 baseline file kept under its old name');
  });

  it('points at every use of the removed imagesDir option and leaves it', async () => {
    const config = [
      'export default {',
      "  env: { pluginVisualRegressionImagesDir: 'snaps' },",
      '};',
      '',
    ].join('\n');
    write('cypress.config.ts', config);
    write(
      'cypress/e2e/a.cy.ts',
      [
        "cy.matchImage({ imagesDir: 'x' });",
        'cy.matchImage({ imagesDir: `${base}/y` });',
        "Cypress.env('pluginVisualRegressionImagesDir', 'z');",
        '',
      ].join('\n'),
    );
    write(
      'scripts/gallery.js',
      "const imagesDir = path.join(root, 'img');\n// copy imagesdir\n",
    );

    const { out } = await run();

    const spec = path.join('cypress', 'e2e', 'a.cy.ts');
    expect(out).toContain(
      "cypress.config.ts:2  pluginVisualRegressionImagesPath: '{spec_path}/snaps'",
    );
    expect(out).toContain(`${spec}:1  imagesPath: '{spec_path}/x'`);
    expect(out).toContain(`${spec}:2  imagesPath: '{spec_path}/<value>'`);
    expect(out).toContain(
      `${spec}:3  pluginVisualRegressionImagesPath: '{spec_path}/z'`,
    );
    expect(out).not.toContain('gallery.js');
    expect(out).toContain('4 uses of imagesDir');
    expect(read('cypress.config.ts')).toBe(config);
  });

  it('warns that Cypress 15.10 reads plugin options from expose', async () => {
    write(
      'cypress.config.ts',
      'export default {\n  env: { pluginVisualRegressionUpdateImages: true },\n};\n',
    );

    const { out } = await run();

    expect(out).toContain('`expose`');
    expect(out).toContain('cypress.config.ts:2');
  });

  it('stops before writing when Cypress is older than 13', async () => {
    project('3.3.10', '12.17.4');
    baseline('snaps/a #0.png');

    const { code, err } = await run();

    expect(code).toBe(1);
    expect(err).toContain('needs Cypress 13 or newer');
    expect(err).toContain('12.17.4');
    expect(read('package.json')).toContain(OLD);
    expect(exists('snaps/a #0.png')).toBe(true);
  });

  it('still shows the plan on --dry-run when Cypress is too old', async () => {
    project('3.3.10', '12.17.4');
    baseline('snaps/a #0.png');

    const { code, out, err } = await run('--dry-run');

    expect(code).toBe(1);
    expect(out).toContain(path.join('snaps', 'a_#0.png'));
    expect(err).toContain('needs Cypress 13 or newer');
  });

  it('stops on a declared Cypress range older than 13 when Cypress is not installed', async () => {
    project('3.3.10', '12.17.4');
    fs.rmSync(path.join(cwd, 'node_modules/cypress'), { recursive: true });

    const { code, err } = await run();

    expect(code).toBe(1);
    expect(err).toContain('^12.17.4');
    expect(read('package.json')).toContain(OLD);
  });

  it('reads the version range from package.json when nothing is installed', async () => {
    fs.rmSync(path.join(cwd, 'node_modules'), { recursive: true });
    baseline('snaps/a #0.png');

    const { code, out } = await run();

    expect(code).toBe(0);
    expect(out).toContain('^3.3.10 (package.json)');
    expect(out).toContain('This project declares ^13.6.0');
    expect(exists('snaps/a_#0.png')).toBe(true);
  });

  it('decides per package in a monorepo', async () => {
    fs.rmSync(path.join(cwd, 'node_modules'), { recursive: true });
    manifest('.', {});
    manifest('packages/a', { [OLD]: '^4.2.0', cypress: '^15.0.0' });
    manifest('packages/b', { [OLD]: '^3.3.10', cypress: '^13.6.0' });
    installed('packages/b', OLD, '3.3.10');
    baseline('packages/b/snaps/old #0.png');

    const { code, out } = await run();

    expect(code).toBe(0);
    expect(out).toContain(
      `3.3.10 (${path.join('packages', 'b', 'package.json')})`,
    );
    expect(out).not.toContain(path.join('packages', 'a', 'package.json') + ')');
    expect(exists('packages/b/snaps/old_#0.png')).toBe(true);
    expect(read('packages/a/package.json')).toContain(NEW);
  });

  it.each(['latest', '*', 'workspace:*', 'github:FRSOURCE/x#abc1234'])(
    'renames baselines even when the range "%s" does not tell the version',
    async (range) => {
      fs.rmSync(path.join(cwd, 'node_modules'), { recursive: true });
      manifest('.', { [OLD]: range });
      baseline('snaps/a #0.png');

      await run();

      expect(exists('snaps/a_#0.png')).toBe(true);
    },
  );

  it('says so when it cannot tell the version and finds no old baseline', async () => {
    fs.rmSync(path.join(cwd, 'node_modules'), { recursive: true });
    manifest('.', { [OLD]: 'latest' });

    const { code, out } = await run();

    expect(code).toBe(0);
    expect(out).toContain('Could not tell the version from "latest"');
    expect(read('package.json')).toContain(NEW);
  });

  it.each([
    ['^3', true],
    ['3.x', true],
    ['>=3.0.0', true],
    [`npm:${OLD}@3.3.10`, true],
    ['^3.0.0 || ^4.0.0', true],
    ['>=4 || ^3', true],
    ['^4.0.0', false],
  ])('treats the range "%s" as older than 4: %s', async (range, legacy) => {
    fs.rmSync(path.join(cwd, 'node_modules'), { recursive: true });
    manifest('.', { [OLD]: range });

    const { out } = await run();

    expect(out.includes('older than 4')).toBe(legacy);
  });

  it('renames leftover baselines in a project that already uses the new name', async () => {
    fs.rmSync(path.join(cwd, 'node_modules'), { recursive: true });
    manifest('.', { [NEW]: '^1.0.0' });
    const pkg = read('package.json');
    write('cypress.config.ts', '');
    write('cypress/support/e2e.ts', '');
    write('tsconfig.json', '{}');
    baseline('snaps/a #0.png');

    const { code, out, io } = await run();

    expect(code).toBe(0);
    expect(exists('snaps/a_#0.png')).toBe(true);
    expect(out).toContain('Renamed 1 baseline file');
    expect(read('package.json')).toBe(pkg);
    expect(io.install).not.toHaveBeenCalled();
  });

  it('can be run again after a rename fails midway', async () => {
    baseline('snaps/a #0.png');
    baseline('snaps/b #0.png');
    const rename = fs.renameSync;
    const spy = vi
      .spyOn(fs, 'renameSync')
      .mockImplementationOnce(rename)
      .mockImplementationOnce(() => {
        throw new Error('EACCES: permission denied');
      });

    const failed = await run();
    spy.mockRestore();

    expect(failed.code).toBe(1);
    expect(failed.err).toContain('EACCES');
    expect(failed.err).toContain('run this again');
    expect(read('package.json')).toContain(OLD);

    const again = await run();

    expect(again.code).toBe(0);
    expect(fs.readdirSync(path.join(cwd, 'snaps')).sort()).toEqual([
      'a_#0.png',
      'b_#0.png',
    ]);
    expect(read('package.json')).toContain(NEW);
  });

  it('warns that versions before 3 changed more', async () => {
    project('2.3.12', '13.6.0');

    const { out } = await run();

    expect(out).toContain('2.3.12 (package.json)');
    expect(out).toContain('read the 3.0.0 notes');
  });
});
