import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { dir, setGracefulCleanup } from 'tmp-promise';
import {
  MANIFEST_SPEC_VERSION,
  ManifestWriter,
  isManifestFileName,
  manifestSchema,
  mergeManifests,
  parseManifestJson,
  readManifestFile,
  readManifestFiles,
  validateAgainst,
  validateManifest,
} from 'visual-regression-manifest';
import { REMOTE_INFO_ENV_KEY } from './constants';
import {
  PACKAGE_NAME,
  createManifestWriter,
  manifestFileNameFor,
  manifestPathFor,
  rendererFor,
  runnerFor,
  targetFor,
  targetPlatformFor,
  toManifestOptions,
  type ManifestWorkerInput,
} from './manifest.utils';

setGracefulCleanup();

const fixture = fs.readFileSync(
  path.resolve(__dirname, '..', '__tests__', 'fixtures', 'screenshot.png'),
);

const workerInput = (
  rootDir: string,
  overrides: Partial<ManifestWorkerInput> = {},
): ManifestWorkerInput => ({
  config: {
    rootDir,
    configFile: path.join(rootDir, 'playwright.config.ts'),
    workers: 2,
    shard: null,
  },
  project: {
    name: 'chromium',
    testDir: path.join(rootDir, 'tests'),
    outputDir: path.join(rootDir, 'test-results'),
    retries: 1,
    use: {
      baseURL: 'http://localhost:3000',
      viewport: { width: 640, height: 400 },
    },
  },
  parallelIndex: 0,
  workerIndex: 0,
  browser: { name: 'chromium', version: '131.0.0.0', headless: true },
  options: { maxDiffThreshold: 0.02 },
  env: {},
  ...overrides,
});

describe('manifestFileNameFor / manifestPathFor', () => {
  it('names the file the way every manifest writer does, with a per-worker-process label', () => {
    expect(manifestFileNameFor(3)).toBe(
      'visual-regression-manifest.playwright.w3.json',
    );
    expect(isManifestFileName(manifestFileNameFor(0))).toBe(true);
  });

  it('defaults to the project outputDir, resolves a configured path against rootDir and honours false', () => {
    const where = {
      rootDir: '/proj',
      outputDir: '/proj/test-results',
      workerIndex: 1,
    };
    expect(manifestPathFor(undefined, where)).toBe(
      path.join(
        '/proj/test-results',
        'visual-regression-manifest.playwright.w1.json',
      ),
    );
    // a configured path is per worker process too, or workers would overwrite each other
    expect(manifestPathFor('out/m.json', where)).toBe(
      path.resolve('/proj', 'out/m.w1.json'),
    );
    expect(manifestPathFor('out/m', where)).toBe(
      path.resolve('/proj', 'out/m.w1'),
    );
    expect(manifestPathFor(false, where)).toBeNull();
  });
});

describe('rendererFor', () => {
  it('is the local browser when no remote browser is in use', () => {
    expect(rendererFor('chromium', '131', {})).toEqual({
      backend: 'native',
      browser: 'chromium',
      browserVersion: '131',
    });
  });

  it('identifies the Docker image started by remoteBrowser()', () => {
    const env = {
      [REMOTE_INFO_ENV_KEY]: JSON.stringify({
        containerId: 'abc',
        image: 'mcr.microsoft.com/playwright:v1.63.0-noble',
        imageDigest: 'sha256:deadbeef',
        playwrightVersion: '1.63.0',
        wsEndpoint: 'ws://127.0.0.1:3000/',
        reused: false,
      }),
    };
    expect(rendererFor('chromium', '131', env)).toEqual({
      backend: 'docker',
      browser: 'chromium',
      browserVersion: '131',
      rendererVersion: '1.63.0',
      imageDigest: 'sha256:deadbeef',
    });
    const noDigest = {
      [REMOTE_INFO_ENV_KEY]: JSON.stringify({
        containerId: 'abc',
        image: 'x',
        playwrightVersion: '1.63.0',
        wsEndpoint: 'ws://127.0.0.1:3000/',
        reused: true,
      }),
    };
    expect(rendererFor('webkit', '18', noDigest)).not.toHaveProperty(
      'imageDigest',
    );
  });
});

describe('toManifestOptions', () => {
  it('records the resolved options in the shared vocabulary and drops callbacks', () => {
    expect(
      toManifestOptions({
        imagesPath: '{spec_path}/__image_snapshots__',
        maxDiffThreshold: 0.01,
        diffConfig: { threshold: 0.1 },
        createMissingImages: true,
        updateImages: 'failures-only',
        screenshotConfig: { fullPage: true, mask: () => [] },
      }),
    ).toEqual({
      // the limit and `diffConfig` are the comparison's: `comparison.maxDiffRatio` and `comparison.options`
      imagesPath: '{spec_path}/__image_snapshots__',
      createMissingImages: true,
      updateImages: 'failures-only',
      forceDeviceScaleFactor: false,
      screenshotConfig: { fullPage: true },
    });
    expect(
      toManifestOptions({
        imagesPath: 'shots',
        maxDiffThreshold: 0,
        diffConfig: {},
        createMissingImages: false,
        updateImages: false,
        title: 'nav',
        matchAgainstPath: 'shots/other.png',
        screenshotConfig: {},
      }),
    ).toMatchObject({ title: 'nav', matchAgainstPath: 'shots/other.png' });
  });
});

describe('createManifestWriter', () => {
  it('describes the Playwright run in the runner block with paths relative to the manifest', async () => {
    const { path: root } = await dir();
    // the manifest sits in `test-results`, so `.` is that directory
    const manifestDir = path.join(root, 'test-results');
    expect(runnerFor(workerInput(root), manifestDir)).toEqual({
      name: 'playwright',
      version: expect.any(String),
      baseUrl: 'http://localhost:3000',
      configFile: '../playwright.config.ts',
      extra: {
        playwright: {
          mode: 'run',
          retries: 1,
          project: 'chromium',
          testDir: '../tests',
          outputDir: '.',
          workers: 2,
          shard: undefined,
          parallelIndex: 0,
          workerIndex: 0,
        },
      },
    });
    expect(
      runnerFor(
        workerInput(root, {
          config: {
            rootDir: root,
            workers: 1,
            shard: { current: 1, total: 2 },
          },
          project: {
            name: '',
            testDir: root,
            outputDir: path.join(root, 'out'),
            retries: 0,
            use: {},
          },
        }),
        root,
      ),
    ).toMatchObject({
      configFile: undefined,
      baseUrl: null,
      extra: {
        playwright: {
          project: undefined,
          testDir: '.',
          outputDir: 'out',
          shard: { current: 1, total: 2 },
        },
      },
    });
  });

  const remoteEnv = (platform: { os?: string; arch?: string } = {}) => ({
    [REMOTE_INFO_ENV_KEY]: JSON.stringify({
      containerId: 'abc',
      image: 'mcr.microsoft.com/playwright:v1.63.0-noble',
      playwrightVersion: '1.63.0',
      wsEndpoint: 'ws://127.0.0.1:3000/',
      reused: false,
      ...platform,
    }),
  });

  it('takes the target platform from this machine for a local browser', () => {
    expect(targetPlatformFor({})).toEqual({
      os: { name: process.platform },
      arch: process.arch,
    });
  });

  it('takes the target platform from the container of a remote browser, not from this machine', () => {
    expect(
      targetPlatformFor(remoteEnv({ os: 'linux', arch: 'not-this-arch' })),
    ).toEqual({ os: { name: 'linux' }, arch: 'not-this-arch' });
    // a container that did not say: Linux, and no architecture rather than this machine's
    expect(targetPlatformFor(remoteEnv())).toEqual({ os: { name: 'linux' } });
  });

  it('records the container as the run target of a remote browser', () => {
    expect(
      targetFor(
        workerInput('/root', {
          env: remoteEnv({ os: 'linux', arch: 'not-this-arch' }),
        }),
      ),
    ).toEqual({
      kind: 'browser',
      os: { name: 'linux' },
      arch: 'not-this-arch',
      browser: { name: 'chromium', version: '131.0.0.0', headless: true },
      viewport: { width: 640, height: 400 },
    });
  });

  it('describes what the worker captures in the run target', () => {
    expect(targetFor(workerInput('/root'))).toEqual({
      kind: 'browser',
      os: { name: process.platform },
      arch: process.arch,
      browser: { name: 'chromium', version: '131.0.0.0', headless: true },
      viewport: { width: 640, height: 400 },
    });
    expect(
      targetFor(
        workerInput('/root', {
          project: { ...workerInput('/root').project, use: {} },
        }),
      ),
    ).not.toHaveProperty('viewport');
  });

  it('writes a manifest that validates against the standard and that consumers parse', async () => {
    const { path: root } = await dir();
    const manifestPath = manifestPathFor(undefined, {
      rootDir: root,
      outputDir: path.join(root, 'test-results'),
      workerIndex: 0,
    }) as string;
    const writer = createManifestWriter(
      manifestPath,
      workerInput(root, {
        env: {
          GITHUB_ACTIONS: 'true',
          GITHUB_REPOSITORY: 'o/r',
          GITHUB_REF: 'refs/pull/7/merge',
          GITHUB_RUN_ID: '9',
        },
      }),
    );
    expect(writer).toBeInstanceOf(ManifestWriter);

    const shots = path.join(root, 'tests', '__image_snapshots__');
    fs.mkdirSync(shots, { recursive: true });
    fs.writeFileSync(path.join(shots, 'home_#0.png'), fixture);
    fs.writeFileSync(path.join(shots, 'home_#0.actual.png'), fixture);
    fs.writeFileSync(path.join(shots, 'home_#0.diff.png'), fixture);

    writer.record({
      actualPath: path.join(shots, 'home_#0.actual.png'),
      baselinePath: path.join(shots, 'home_#0.png'),
      testFile: path.join(root, 'tests', 'home.spec.ts'),
      titlePath: ['home', 'renders'],
      retry: 0,
      status: 'failed',
      diffRatio: 0.2,
      maxDiffRatio: 0.01,
      baselineWritten: false,
      actualSize: { width: 2, height: 2 },
      baselineSize: { width: 1, height: 1 },
      target: {
        viewport: { width: 640, height: 400 },
      },
      extra: {
        pixsame: {
          options: toManifestOptions({
            imagesPath: '{spec_path}/__image_snapshots__',
            maxDiffThreshold: 0.01,
            diffConfig: {},
            createMissingImages: true,
            updateImages: false,
            screenshotConfig: {},
          }),
        },
      },
      renderer: rendererFor('chromium', '131.0.0.0', {}),
      message: '20% of pixels differ',
    });
    writer.record({
      actualPath: path.join(shots, 'nav_#0.actual.png'),
      baselinePath: path.join(shots, 'nav_#0.png'),
      testFile: path.join(root, 'tests', 'home.spec.ts'),
      titlePath: ['home', 'nav'],
      retry: 0,
      status: 'created',
      baselineWritten: true,
      message: 'created',
    });

    const manifest = readManifestFile(manifestPath);
    expect(validateManifest(manifest)).toEqual([]);
    // the JSON on disk, not the parsed manifest, against the schema of spec 1.0.0-beta.3
    const onDisk = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(onDisk.specVersion).toBe('1.0.0-beta.3');
    expect(validateAgainst(manifestSchema, onDisk)).toEqual([]);
    for (const gone of ['platform', 'projectRoot', 'options'])
      expect(onDisk).not.toHaveProperty(gone);
    expect(() =>
      parseManifestJson(fs.readFileSync(manifestPath, 'utf8'), manifestPath),
    ).not.toThrow();
    expect(manifest).toMatchObject({
      reportFormat: 'visual-regression-manifest',
      specVersion: MANIFEST_SPEC_VERSION,
      host: { os: { name: process.platform } },
      tool: {
        name: PACKAGE_NAME,
        version: expect.any(String),
        config: { maxDiffThreshold: 0.02 },
      },
      ci: {
        provider: 'github',
        repositoryName: 'o/r',
        pullRequest: { number: 7 },
      },
      runner: {
        name: 'playwright',
        extra: { playwright: { parallelIndex: 0, workerIndex: 0 } },
      },
      target: {
        kind: 'browser',
        browser: { name: 'chromium', version: '131.0.0.0', headless: true },
        viewport: { width: 640, height: 400 },
      },
    });
    expect(manifest.entries.map((e) => [e.name, e.status])).toEqual([
      ['home_#0', 'failed'],
      ['nav_#0', 'created'],
    ]);
    expect(manifest.entries[0]).toMatchObject({
      // every path is relative to the manifest, which is in `test-results`
      test: {
        filePath: '../tests/home.spec.ts',
        titlePath: ['home', 'renders'],
      },
      images: {
        baseline: {
          path: '../tests/__image_snapshots__/home_#0.png',
          width: 1,
        },
        actual: { path: '../tests/__image_snapshots__/home_#0.actual.png' },
        diff: { path: '../tests/__image_snapshots__/home_#0.diff.png' },
      },
      target: { viewport: { width: 640, height: 400 } },
      renderer: { backend: 'native', browser: 'chromium' },
      hashes: { baseline: expect.stringMatching(/^[0-9a-f]{64}$/) },
    });
  });

  it('merges the files of several worker processes into one run, the retried worker winning', async () => {
    const { path: root } = await dir();
    const outputDir = path.join(root, 'test-results');
    const env = {
      GITHUB_ACTIONS: 'true',
      GITHUB_REPOSITORY: 'o/r',
      GITHUB_RUN_ID: '9',
      GITHUB_RUN_ATTEMPT: '1',
      GITHUB_WORKSPACE: root,
    };
    const shots = path.join(root, 'tests', '__image_snapshots__');
    fs.mkdirSync(shots, { recursive: true });
    for (const name of ['home_#0.png', 'nav_#0.png', 'nav_#0.actual.png'])
      fs.writeFileSync(path.join(shots, name), fixture);
    const entry = (
      name: string,
      retry: number,
      status: 'passed' | 'failed',
    ) => ({
      actualPath: path.join(shots, `${name}.actual.png`),
      baselinePath: path.join(shots, `${name}.png`),
      testFile: path.join(root, 'tests', 'home.spec.ts'),
      titlePath: ['home', name],
      retry,
      status,
      target: { os: { name: 'linux' }, browser: { name: 'chromium' } },
    });

    // worker 0 ran two tests and failed on the second; Playwright then
    // restarted the slot as worker 2 (index 1 was busy), which retried it
    const workers = [
      { workerIndex: 0, parallelIndex: 0 },
      { workerIndex: 2, parallelIndex: 0 },
    ].map((w) =>
      createManifestWriter(
        manifestPathFor(undefined, {
          rootDir: root,
          outputDir,
          workerIndex: w.workerIndex,
        }) as string,
        workerInput(root, { ...w, env }),
      ),
    );
    workers[0].record(entry('home_#0', 0, 'passed'));
    workers[0].record(entry('nav_#0', 0, 'failed'));
    workers[1].record(entry('nav_#0', 1, 'passed'));

    const files = readManifestFiles(outputDir);
    expect(files.map((f) => path.basename(f.file))).toEqual([
      'visual-regression-manifest.playwright.w0.json',
      'visual-regression-manifest.playwright.w2.json',
    ]);
    // the same identity in every file: one run, one commit
    expect(new Set(files.map((f) => f.manifest.ci?.buildId))).toEqual(
      new Set(['9']),
    );

    const run = mergeManifests(
      files.map((f) => ({ manifest: f.manifest, label: f.file })),
      { buildId: '9', repositoryName: 'o/r' },
    );
    // the merger cannot tell a Playwright retry in a fresh worker from two
    // baselines sharing one identity, so it flags the repeated entry; the
    // later file still wins below
    expect(run.warnings).toEqual([
      expect.stringMatching(
        /^.*w2\.json: `nav_#0` \(linux \/ chromium\) was also reported by .*w0\.json with a different result/,
      ),
    ]);
    expect(
      run.entries.map((e) => [
        e.entry.name,
        e.entry.status,
        e.entry.test?.retry,
        path.basename(e.source.label as string),
      ]),
    ).toEqual([
      ['home_#0', 'passed', 0, 'visual-regression-manifest.playwright.w0.json'],
      // the later file wins, which is the retry as long as files sort by worker index
      ['nav_#0', 'passed', 1, 'visual-regression-manifest.playwright.w2.json'],
    ]);
    expect(run.needsHuman).toEqual([]);
    expect(run.entries.every((e) => e.repoPaths.baseline)).toBe(true);
  });
});
