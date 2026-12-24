import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { dir, setGracefulCleanup } from 'tmp-promise';
import {
  isManifestFileName,
  mergeManifests,
  readManifestFile,
  readManifestFiles,
  validateManifest,
} from 'visual-regression-manifest';
import { PACKAGE_NAME } from './constants.js';
import {
  createManifestWriter,
  manifestFileNameFor,
  manifestLabelFor,
  manifestPathFor,
  rendererFor,
  runnerFor,
  targetFor,
  toManifestOptions,
  type ManifestProjectInput,
} from './manifest.utils.js';

setGracefulCleanup();

const fixture = fs.readFileSync(
  path.resolve(
    import.meta.dirname,
    '..',
    '__tests__',
    'fixtures',
    'screenshot.png',
  ),
);

const projectInput = (
  rootDir: string,
  overrides: Partial<ManifestProjectInput> = {},
): ManifestProjectInput => ({
  rootDir,
  configFile: path.join(rootDir, 'vitest.config.ts'),
  vitestVersion: '5.1.2',
  projectName: 'chromium',
  provider: 'playwright',
  browser: { name: 'chromium', version: '131.0.0.0', headless: true },
  viewport: { width: 640, height: 400 },
  mode: 'run',
  retries: 1,
  options: { maxDiffThreshold: 0.02 },
  env: {},
  ...overrides,
});

describe('manifestLabelFor', () => {
  it('uses the project name, made safe for a file name', () => {
    expect(manifestLabelFor('chromium', 'chromium')).toBe('chromium');
    expect(manifestLabelFor('ui (chromium)', 'chromium')).toBe('ui-chromium');
    expect(manifestLabelFor('a/b\\c d', 'webkit')).toBe('a-b-c-d');
  });

  it('falls back to the browser, then to a fixed word', () => {
    expect(manifestLabelFor('', 'firefox')).toBe('firefox');
    expect(manifestLabelFor('()', '')).toBe('default');
  });

  it('adds the shard of a sharded run', () => {
    expect(manifestLabelFor('', 'chromium', { index: 1, count: 3 })).toBe(
      'chromium.shard-1-of-3',
    );
  });
});

describe('manifestPathFor', () => {
  const where = { rootDir: path.resolve('/root'), label: 'chromium' };

  it('defaults to test-results in the project root, one file per project', () => {
    expect(manifestPathFor(undefined, where)).toBe(
      path.resolve(
        '/root/test-results/visual-regression-manifest.vitest.chromium.json',
      ),
    );
    expect(isManifestFileName(manifestFileNameFor('chromium'))).toBe(true);
  });

  it('puts the project label into a configured path', () => {
    expect(manifestPathFor('reports/run.json', where)).toBe(
      path.resolve('/root/reports/run.chromium.json'),
    );
    expect(manifestPathFor(path.resolve('/abs/run.json'), where)).toBe(
      path.resolve('/abs/run.chromium.json'),
    );
  });

  it('is null when the manifest is turned off', () => {
    expect(manifestPathFor(false, where)).toBeNull();
  });
});

describe('the run header', () => {
  it('describes Vitest, relative to the directory of the manifest', () => {
    const rootDir = path.resolve('/root');
    expect(
      runnerFor(
        projectInput(rootDir, { shard: { index: 2, count: 3 }, mode: 'watch' }),
        path.join(rootDir, 'test-results'),
      ),
    ).toEqual({
      name: 'vitest',
      version: '5.1.2',
      baseUrl: null,
      configFile: '../vitest.config.ts',
      extra: {
        vitest: {
          mode: 'watch',
          project: 'chromium',
          root: '..',
          provider: 'playwright',
          retries: 1,
          shard: { index: 2, count: 3 },
        },
      },
    });
  });

  it('leaves out what the project does not say', () => {
    const runner = runnerFor(
      projectInput('/root', { configFile: undefined, projectName: '' }),
      '/root',
    );
    expect(runner.configFile).toBeUndefined();
    expect(runner.extra?.vitest).toMatchObject({ root: '.' });
    expect(
      (runner.extra?.vitest as { project?: string }).project,
    ).toBeUndefined();
  });

  it('names the browser on this machine as the target and the renderer', () => {
    expect(targetFor(projectInput('/root'))).toEqual({
      kind: 'browser',
      os: { name: process.platform },
      arch: process.arch,
      browser: { name: 'chromium', version: '131.0.0.0', headless: true },
      viewport: { width: 640, height: 400 },
    });
    // a provider that does not tell the browser version, and no fixed viewport
    expect(targetFor({ browser: { name: 'chrome', headless: false } })).toEqual(
      {
        kind: 'browser',
        os: { name: process.platform },
        arch: process.arch,
        browser: { name: 'chrome', headless: false },
      },
    );
    expect(rendererFor('chromium', '131.0.0.0')).toEqual({
      backend: 'native',
      browser: 'chromium',
      browserVersion: '131.0.0.0',
    });
    expect(rendererFor('chrome', undefined)).toEqual({
      backend: 'native',
      browser: 'chrome',
    });
  });
});

describe('toManifestOptions', () => {
  it('records the resolved options under the keys the other packages use', () => {
    expect(
      toManifestOptions({
        imagesPath: '{spec_path}/__image_snapshots__',
        maxDiffThreshold: 0.01,
        diffConfig: {},
        createMissingImages: true,
        updateImages: 'failures-only',
        title: 'card',
        matchAgainstPath: 'shots/card.png',
        screenshotConfig: { scale: 'css' },
      }),
    ).toEqual({
      imagesPath: '{spec_path}/__image_snapshots__',
      title: 'card',
      createMissingImages: true,
      updateImages: 'failures-only',
      forceDeviceScaleFactor: false,
      matchAgainstPath: 'shots/card.png',
      screenshotConfig: { scale: 'css' },
    });
  });
});

describe('createManifestWriter', () => {
  it('writes one valid manifest per project, and they merge', async () => {
    const { path: root } = await dir();
    const shots = path.join(root, 'src', '__image_snapshots__');
    fs.mkdirSync(shots, { recursive: true });
    const files = ['chromium', 'firefox'].map((browser) => {
      const file = manifestPathFor(undefined, {
        rootDir: root,
        label: browser,
      }) as string;
      const writer = createManifestWriter(
        file,
        projectInput(root, {
          projectName: browser,
          browser: { name: browser, version: '1.0', headless: true },
        }),
      );
      const baseline = path.join(shots, `card-${browser}_#0.png`);
      fs.writeFileSync(baseline, fixture);
      writer.record({
        actualPath: path.join(shots, `card-${browser}_#0.actual.png`),
        baselinePath: baseline,
        testFile: path.join(root, 'src', 'card.test.ts'),
        titlePath: ['card'],
        status: 'passed',
        diffRatio: 0,
      });
      return file;
    });

    for (const file of files) {
      const manifest = readManifestFile(file);
      expect(validateManifest(manifest)).toEqual([]);
      expect(manifest.tool).toMatchObject({
        name: PACKAGE_NAME,
        config: { maxDiffThreshold: 0.02 },
      });
      // every path is relative to the directory of the manifest file
      expect(manifest.entries[0]).toMatchObject({
        test: { filePath: '../src/card.test.ts' },
        images: {
          baseline: {
            path: expect.stringMatching(
              /^\.\.\/src\/__image_snapshots__\/card-/,
            ),
          },
        },
      });
    }
    const read = readManifestFiles(path.join(root, 'test-results'));
    expect(read.map((f) => path.basename(f.file))).toEqual([
      'visual-regression-manifest.vitest.chromium.json',
      'visual-regression-manifest.vitest.firefox.json',
    ]);
    const merged = mergeManifests(
      read.map((f) => ({ manifest: f.manifest, label: f.file })),
    );
    expect(merged.entries).toHaveLength(2);
    expect(merged.warnings).toEqual([]);
  });
});
