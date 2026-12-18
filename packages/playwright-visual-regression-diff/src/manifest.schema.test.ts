import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';
import { dir, setGracefulCleanup } from 'tmp-promise';
import {
  MANIFEST_SPEC_VERSION,
  manifestSchema,
  validateAgainst,
  type Manifest,
} from 'visual-regression-manifest';
import { compareImages, createComparison } from './compare';
import {
  createManifestWriter,
  rendererFor,
  toManifestOptions,
  type ManifestWorkerInput,
} from './manifest.utils';

setGracefulCleanup();

const fixtures = path.resolve(__dirname, '..', '__tests__', 'fixtures');
const oldImg = fs.readFileSync(path.join(fixtures, 'screenshot.png'));
const newImg = fs.readFileSync(path.join(fixtures, 'screenshot.actual.png'));

describe('the manifest the package writes', () => {
  it('validates against the JSON Schema of the manifest spec', async () => {
    const { path: root } = await dir();
    const input: ManifestWorkerInput = {
      config: {
        rootDir: root,
        configFile: path.join(root, 'playwright.config.ts'),
        workers: 2,
        shard: { current: 1, total: 2 },
      },
      project: {
        name: 'chromium',
        testDir: path.join(root, 'tests'),
        outputDir: path.join(root, 'test-results'),
        retries: 1,
        use: {
          baseURL: 'http://localhost:3000',
          viewport: { width: 640, height: 400 },
        },
      },
      parallelIndex: 0,
      workerIndex: 3,
      browser: { name: 'chromium', version: '131.0.0.0', headless: true },
      options: { maxDiffThreshold: 0.02, updateImages: 'failures-only' },
      env: {
        GITHUB_ACTIONS: 'true',
        GITHUB_REPOSITORY: 'o/r',
        GITHUB_REF: 'refs/pull/7/merge',
        GITHUB_RUN_ID: '9',
      },
    };
    const manifestPath = path.join(
      root,
      'test-results',
      'visual-regression-manifest.playwright.w3.json',
    );
    const writer = createManifestWriter(manifestPath, input);
    const comparer = await createComparison(writer, { rootDir: root });

    // one comparison per status, through the real comparer
    const shots = path.join(root, 'tests', '__image_snapshots__');
    fs.mkdirSync(shots, { recursive: true });
    const matchOptions = {
      imagesPath: '{spec_path}/__image_snapshots__',
      maxDiffThreshold: 0.01,
      diffConfig: { threshold: 0.1 },
      createMissingImages: true,
      updateImages: false as const,
      screenshotConfig: {},
    };
    const shot = async (
      name: string,
      imgNew: Buffer,
      baseline: Buffer | null,
      overrides: Partial<Parameters<typeof compareImages>[0]> = {},
    ) => {
      const baselinePath = path.join(shots, `${name}.png`);
      if (baseline) fs.writeFileSync(baselinePath, baseline);
      await compareImages(
        {
          imgNew,
          actualPath: path.join(shots, `${name}.actual.png`),
          baselinePath,
          name,
          createMissingImages: true,
          updateImages: false,
          maxDiffThreshold: matchOptions.maxDiffThreshold,
          diffConfig: matchOptions.diffConfig,
          test: {
            filePath: path.join(root, 'tests', 'home.spec.ts'),
            titlePath: ['home', name],
            retry: 0,
          },
          target: {
            kind: 'browser',
            os: { name: process.platform },
            arch: process.arch,
            browser: { name: 'chromium', version: '131.0.0.0', headless: true },
            viewport: { width: 640, height: 400 },
          },
          extra: { pixsame: { options: toManifestOptions(matchOptions) } },
          entry: { renderer: rendererFor('chromium', '131.0.0.0', {}) },
          ...overrides,
        },
        comparer,
      );
    };
    await shot('same', oldImg, oldImg);
    await shot('changed', newImg, oldImg);
    await shot('fresh', oldImg, null);
    await shot('missing', oldImg, null, { createMissingImages: false });
    await shot('updated', newImg, oldImg, { updateImages: true });

    const manifest = JSON.parse(
      fs.readFileSync(manifestPath, 'utf8'),
    ) as Manifest;

    expect(manifest.specVersion).toBe(MANIFEST_SPEC_VERSION);
    expect(manifest.specVersion).toBe('1.0.0-beta.3');
    expect(manifest.entries.map((e) => e.status).sort()).toEqual([
      'created',
      'failed',
      'missing-baseline',
      'passed',
      'updated',
    ]);
    expect(validateAgainst(manifestSchema, manifest)).toEqual([]);
    // the shape that replaced `platform`, `projectRoot` and `options`
    for (const gone of ['platform', 'projectRoot', 'options']) {
      expect(manifest).not.toHaveProperty(gone);
    }
    expect(manifest.tool.config).toEqual(input.options);
    expect(manifest.target?.browser?.name).toBe('chromium');
  });
});
