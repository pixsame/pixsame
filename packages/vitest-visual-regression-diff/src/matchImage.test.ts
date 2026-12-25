import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { readLayout, type LayoutNode } from '@pixsame/analysis';
import { dir, setGracefulCleanup } from 'tmp-promise';
import { readManifestFile, validateManifest } from 'visual-regression-manifest';
import { createComparison } from './compare.js';
import { createManifestWriter, rendererFor } from './manifest.utils.js';
import {
  environmentFor,
  runMatchImage,
  toLayout,
  withDefaults,
  type MatchImageEnv,
} from './matchImage.js';
import { createSerializer } from './plugin.js';
import type { MatchImagePayload } from './types.js';
import { UPDATE_IMAGES_ENV } from './update.utils.js';

setGracefulCleanup();

const fixtures = path.resolve(
  import.meta.dirname,
  '..',
  '__tests__',
  'fixtures',
);
// 125x125 and 250x181 images that differ in size and content
const oldImg = fs.readFileSync(path.join(fixtures, 'screenshot.png'));
const newImg = fs.readFileSync(path.join(fixtures, 'screenshot.actual.png'));

const node = (tag: string, kids: LayoutNode[] = []): LayoutNode => ({
  tag,
  rect: [0, 0, 125, 125],
  kids,
});

const setup = async (overrides: Partial<MatchImageEnv> = {}) => {
  const { path: rootDir } = await dir();
  const manifestPath = path.join(
    rootDir,
    'test-results',
    'visual-regression-manifest.vitest.chromium.json',
  );
  const browser = { name: 'chromium', version: '131.0.0.0', headless: true };
  const writer = createManifestWriter(manifestPath, {
    rootDir,
    projectName: 'chromium',
    provider: 'playwright',
    browser,
    mode: 'run',
    options: {},
    env: {},
  });
  const onOldBaseline = vi.fn();
  const env: MatchImageEnv = {
    rootDir,
    testPath: path.join(rootDir, 'src', 'card.test.ts'),
    browser,
    projectName: 'chromium',
    renderer: rendererFor(browser.name, browser.version),
    comparer: createComparison(writer, { rootDir }),
    globals: {},
    assertAccess: () => undefined,
    serialize: createSerializer(),
    onOldBaseline,
    ...overrides,
  };
  const payload = (
    image: Buffer,
    extra: Partial<MatchImagePayload> = {},
  ): MatchImagePayload => ({
    screenshot: image.toString('base64'),
    options: {},
    title: 'card renders',
    index: 0,
    titlePath: ['card', 'renders'],
    retry: 0,
    viewport: { width: 640, height: 400 },
    ...extra,
  });
  const shots = path.join(rootDir, 'src', '__image_snapshots__');
  return { rootDir, env, payload, shots, manifestPath, onOldBaseline };
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('withDefaults', () => {
  it('lays the options of a call over the global ones and fills the rest', () => {
    expect(
      withDefaults(
        { maxDiffThreshold: 0.2, imagesPath: 'shots' },
        { maxDiffThreshold: 0.05, title: 'card' },
      ),
    ).toEqual({
      imagesPath: 'shots',
      maxDiffThreshold: 0.05,
      diffConfig: {},
      createMissingImages: true,
      updateImages: false,
      title: 'card',
      matchAgainstPath: undefined,
      screenshotConfig: {},
      analysis: true,
    });
  });

  it('lets the environment override updateImages for one run', () => {
    vi.stubEnv(UPDATE_IMAGES_ENV, 'failures-only');
    expect(withDefaults({ updateImages: false }, {}).updateImages).toBe(
      'failures-only',
    );
  });
});

describe('toLayout', () => {
  const env = environmentFor(rendererFor('chromium', '131.0.0.0'), 'linux');

  it('adds the scale measured from the image and what rendered it', () => {
    expect(
      toLayout(
        { size: { width: 62.5, height: 62.5 }, count: 1, root: node('body') },
        oldImg,
        env,
      ),
    ).toEqual({
      env: { os: 'linux', browser: 'chromium', browserVersion: '131.0.0.0' },
      size: { width: 62.5, height: 62.5 },
      scale: 2,
      count: 1,
      root: node('body'),
    });
  });

  it('is undefined without a snapshot, a size or a PNG', () => {
    const snapshot = {
      size: { width: 125, height: 125 },
      count: 1,
      root: node('body'),
    };
    expect(toLayout(undefined, oldImg, env)).toBeUndefined();
    expect(
      toLayout({ ...snapshot, size: { width: 0, height: 0 } }, oldImg, env),
    ).toBeUndefined();
    expect(toLayout(snapshot, Buffer.from('not a png'), env)).toBeUndefined();
  });

  it('describes a renderer that does not tell its version', () => {
    expect(environmentFor(rendererFor('chrome', undefined), 'darwin')).toEqual({
      os: 'darwin',
      browser: 'chrome',
    });
  });
});

describe('runMatchImage', () => {
  it('creates the baseline next to the test file, then passes against it', async () => {
    const { env, payload, shots, manifestPath } = await setup();
    const layout = {
      size: { width: 125, height: 125 },
      count: 1,
      root: node('body'),
    };

    const first = await runMatchImage(env, payload(oldImg, { layout }));
    expect(first).toMatchObject({
      name: 'card renders_#0',
      error: false,
      status: 'created',
      diffValue: undefined,
      imgPath: path.join(shots, 'card renders_#0.png'),
      imgNewPath: path.join(shots, 'card renders_#0.actual.png'),
      imgDiffPath: path.join(shots, 'card renders_#0.diff.png'),
    });
    // the baseline carries the layout of the page, for a later failure
    expect(readLayout(fs.readFileSync(first.imgPath))).toMatchObject({
      env: { os: process.platform, browser: 'chromium' },
      scale: 1,
    });

    const second = await runMatchImage(env, payload(oldImg, { layout }));
    expect(second).toMatchObject({
      error: false,
      status: 'passed',
      diffValue: 0,
    });
    expect(fs.existsSync(second.imgNewPath)).toBe(false);

    const manifest = readManifestFile(manifestPath);
    expect(validateManifest(manifest)).toEqual([]);
    expect(manifest.entries).toHaveLength(1);
    expect(manifest.entries[0]).toMatchObject({
      name: 'card renders_#0',
      status: 'passed',
      test: {
        filePath: '../src/card.test.ts',
        titlePath: ['card', 'renders'],
        retry: 0,
      },
      target: {
        kind: 'browser',
        browser: { name: 'chromium', version: '131.0.0.0', headless: true },
        viewport: { width: 640, height: 400 },
      },
      renderer: { backend: 'native', browser: 'chromium' },
      extra: {
        pixsame: {
          options: { imagesPath: '{spec_path}/__image_snapshots__' },
        },
      },
    });
  });

  it('fails on a change, keeps the review files and says where they are', async () => {
    const { env, payload, shots } = await setup();
    await runMatchImage(env, payload(oldImg));

    const failed = await runMatchImage(env, payload(newImg));

    expect(failed).toMatchObject({ error: true, status: 'failed' });
    expect(failed.diffValue).toBeGreaterThan(0.01);
    expect(failed.message.split('\n').slice(-4)).toEqual([
      'Baseline: src/__image_snapshots__/card renders_#0.png',
      'Actual: src/__image_snapshots__/card renders_#0.actual.png',
      'Diff: src/__image_snapshots__/card renders_#0.diff.png',
      'Review and replace baselines: npx pixsame review',
    ]);
    expect(fs.readdirSync(shots).sort()).toEqual([
      'card renders_#0.actual.png',
      'card renders_#0.diff.png',
      'card renders_#0.png',
    ]);
  });

  it('fails without a baseline when it may not create one', async () => {
    const { env, payload, shots } = await setup({
      globals: { createMissingImages: false },
    });
    const result = await runMatchImage(env, payload(oldImg));
    expect(result).toMatchObject({ error: true, status: 'missing-baseline' });
    expect(result.message).toMatch(/createMissingImages/);
    expect(fs.existsSync(path.join(shots, 'card renders_#0.png'))).toBe(false);
  });

  it('resolves imagesPath tokens, the counter and matchAgainstPath', async () => {
    const { env, payload, rootDir } = await setup({
      globals: { imagesPath: 'shots/{platform}' },
    });
    const first = await runMatchImage(env, payload(oldImg));
    expect(first.imgPath).toBe(
      path.join(
        rootDir,
        'shots',
        `${process.platform}-chromium`,
        'card renders_#0.png',
      ),
    );
    // the second screenshot of the title compares against the first one's baseline
    const second = await runMatchImage(
      env,
      payload(oldImg, {
        index: 1,
        options: {
          matchAgainstPath: path.relative(rootDir, first.imgPath),
        },
      }),
    );
    expect(second).toMatchObject({ status: 'passed', imgPath: first.imgPath });
    expect(second.imgNewPath).toMatch(/card renders_#1\.actual\.png$/);
  });

  it('keeps two projects of one browser apart: {project} in the path, the name as the variant', async () => {
    const { env, payload, rootDir, manifestPath } = await setup({
      projectName: 'mobile',
      globals: { imagesPath: '{spec_path}/__image_snapshots__/{project}' },
    });
    const result = await runMatchImage(env, payload(oldImg));
    expect(result.imgPath).toBe(
      path.join(
        rootDir,
        'src',
        '__image_snapshots__',
        'mobile',
        'card renders_#0.png',
      ),
    );
    await env.comparer.close();
    expect(readManifestFile(manifestPath).entries[0].variant).toBe('mobile');
  });

  it('refuses a matchAgainstPath that is not a PNG file', async () => {
    const { env, payload, rootDir } = await setup();
    await expect(
      runMatchImage(
        env,
        payload(oldImg, {
          options: { matchAgainstPath: 'vitest.config.ts', updateImages: true },
        }),
      ),
    ).rejects.toThrow(/has to point to a \.png file/);
    expect(fs.existsSync(path.join(rootDir, 'vitest.config.ts'))).toBe(false);
  });

  it('refuses a path the browser side may not touch, before anything is written', async () => {
    const { env, payload, rootDir } = await setup({
      assertAccess: (file) => {
        if (!file.startsWith(rootDir)) throw new Error(`denied: ${file}`);
      },
    });
    const outside = path.resolve(rootDir, '..', 'elsewhere');
    await expect(
      runMatchImage(
        env,
        payload(oldImg, { options: { imagesPath: '../elsewhere' } }),
      ),
    ).rejects.toThrow(/denied/);
    expect(fs.existsSync(outside)).toBe(false);
  });

  it('tells about a baseline that has no page layout', async () => {
    const { env, payload, shots, onOldBaseline } = await setup();
    fs.mkdirSync(shots, { recursive: true });
    fs.writeFileSync(path.join(shots, 'card renders_#0.png'), oldImg);
    const layout = {
      size: { width: 125, height: 125 },
      count: 1,
      root: node('body'),
    };

    await runMatchImage(env, payload(oldImg, { layout }));
    expect(onOldBaseline).toHaveBeenCalledWith(
      expect.stringMatching(/saved before page layouts were recorded/),
    );

    // with analysis off nothing is read from the baseline, so nothing is said
    onOldBaseline.mockClear();
    await runMatchImage(
      env,
      payload(oldImg, { layout, options: { analysis: false } }),
    );
    expect(onOldBaseline).not.toHaveBeenCalled();
  });

  it('creates one baseline when two browser instances ask at the same time', async () => {
    const { env, payload } = await setup();
    const results = await Promise.all([
      runMatchImage(env, payload(oldImg)),
      runMatchImage(env, payload(oldImg)),
      runMatchImage(env, payload(oldImg)),
    ]);
    expect(results.map((r) => r.status)).toEqual([
      'created',
      'passed',
      'passed',
    ]);
  });
});
