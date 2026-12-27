import { it, expect, describe, beforeEach, afterEach, vi } from 'vitest';
import path from 'path';
import { promises as fs, existsSync, readFileSync } from 'fs';
import sharp from 'sharp';
import { ANALYSIS_VERSION } from '@pixsame/analysis';
import { dir, file, setGracefulCleanup, withFile } from 'tmp-promise';
import {
  approveImageTask,
  compareImagesTask,
  resetOldBaselineNotice,
  doesFileExistTask,
  getScreenshotPathInfoTask,
  CompareImagesCfg,
  cleanupImagesTask,
  recordPendingDiffTask,
  getPendingDiffsTask,
  clearPendingDiffsTask,
  initTaskHook,
} from './task.hook';
import { generateScreenshotPath } from './screenshotPath.utils';
import { getPNGMetadata, isImageGeneratedByPlugin } from './image.utils';
import { IMAGE_SNAPSHOT_PREFIX, TASK } from './constants';
import {
  getManifestEntries,
  getManifestPath,
  resetManifest,
} from './manifest.utils';
import type { Manifest } from './types';

setGracefulCleanup();

const fixturesPath = path.resolve(__dirname, '..', '__tests__', 'fixtures');
const oldImgFixture = 'screenshot.png';
const newImgFixture = 'screenshot.actual.png';
const newFileContent = 'new file content';

const generateConfig = async (cfg: Partial<CompareImagesCfg>) => ({
  updateImages: false,
  createMissingImages: true,
  scaleFactor: 1,
  title: 'some title',
  imgNew: await writeTmpFixture((await file()).path, newImgFixture),
  imgOld: await writeTmpFixture((await file()).path, oldImgFixture),
  maxDiffThreshold: 0.5,
  diffConfig: {},
  ...cfg,
});
// sharp drops tEXt chunks on re-encode, which yields a PNG without the plugin
// metadata - exactly what Cypress hands over as the .actual.png file
const stripMetadata = (png: Buffer) => sharp(png).png().toBuffer();
const pngSize = async (base64: string) => {
  const { width, height } = await sharp(
    Buffer.from(base64, 'base64'),
  ).metadata();
  return { width, height };
};
const writeUnstampedFixture = async (
  pathToWriteTo: string,
  fixtureName: string,
) => {
  await fs.mkdir(path.dirname(pathToWriteTo), { recursive: true });
  await fs.writeFile(
    pathToWriteTo,
    await stripMetadata(
      await fs.readFile(path.join(fixturesPath, fixtureName)),
    ),
  );
  return pathToWriteTo;
};
const writeTmpFixture = async (pathToWriteTo: string, fixtureName: string) => {
  await fs.mkdir(path.dirname(pathToWriteTo), { recursive: true });
  await fs.writeFile(
    pathToWriteTo,
    await fs.readFile(path.join(fixturesPath, fixtureName)),
  );
  return pathToWriteTo;
};

describe('the getScreenshotPathInfo task', () => {
  it('looks for a baseline under an old long name in the project root of the config', async () => {
    const { path: projectRoot, cleanup } = await dir({ unsafeCleanup: true });
    const title = '图'.repeat(82);
    await fs.mkdir(path.join(projectRoot, 'images'));
    await fs.writeFile(path.join(projectRoot, 'images', `${title}_#0.png`), '');
    const task = initTaskHook({
      projectRoot,
    } as Cypress.PluginConfigOptions)[TASK.getScreenshotPathInfo];
    const cfg = {
      titleFromOptions: title,
      imagesPath: 'images',
      specPath: 'spec.ts',
      currentRetryNumber: 0,
      testId: 'long-name',
      pathVariables: { os: 'linux', browser: 'electron' },
      // what a page could send; the config wins
      projectRoot: path.join(projectRoot, 'nowhere'),
    };
    expect(task(cfg).title).toBe(`${title}_#0.actual`);
    await cleanup();
  });
});

describe('getScreenshotPathInfoTask', () => {
  const specPath = 'some/nested/spec-path/spec.ts';

  it('returns sanitized path and title', () => {
    expect(
      getScreenshotPathInfoTask({
        titleFromOptions: 'some-title-withśpęćiał人物',
        imagesPath: 'nested/images/dir',
        specPath,
        currentRetryNumber: 0,
        testId: 'r1',
        pathVariables: { os: 'linux', browser: 'electron' },
      }),
    ).toEqual({
      screenshotPath:
        '__cp-visual-regression-diff_snapshots__/nested/images/dir/some-title-withśpęćiał人物_#0.actual.png',
      title: 'some-title-withśpęćiał人物_#0.actual',
    });
  });

  it('supports the {spec_path}/.../{platform} layout', () => {
    expect(
      getScreenshotPathInfoTask({
        titleFromOptions: 'some-title',
        imagesPath: '{spec_path}/__image_snapshots__/{platform}',
        specPath,
        currentRetryNumber: 0,
        testId: 'r1',
        pathVariables: { os: 'darwin', browser: 'firefox' },
      }).screenshotPath,
    ).toBe(
      path.join(
        IMAGE_SNAPSHOT_PREFIX,
        'some/nested/spec-path/__image_snapshots__/darwin-firefox/some-title_#0.actual.png',
      ),
    );
  });

  it('supports {spec_path} variable', () => {
    expect(
      getScreenshotPathInfoTask({
        titleFromOptions: 'some-title',
        imagesPath: '{spec_path}/images/dir',
        specPath,
        currentRetryNumber: 0,
        testId: 'r1',
        pathVariables: { os: 'linux', browser: 'electron' },
      }),
    ).toEqual({
      screenshotPath:
        '__cp-visual-regression-diff_snapshots__/some/nested/spec-path/images/dir/some-title_#0.actual.png',
      title: 'some-title_#0.actual',
    });
  });

  it('supports OS-specific absolute paths', () => {
    expect(
      getScreenshotPathInfoTask({
        titleFromOptions: 'some-title',
        imagesPath: '/images/dir',
        specPath,
        currentRetryNumber: 0,
        testId: 'r1',
        pathVariables: { os: 'linux', browser: 'electron' },
      }),
    ).toEqual({
      screenshotPath:
        '__cp-visual-regression-diff_snapshots__/{unix_system_root_path}/images/dir/some-title_#0.actual.png',
      title: 'some-title_#0.actual',
    });

    expect(
      getScreenshotPathInfoTask({
        titleFromOptions: 'some-title',
        imagesPath: 'C:/images/dir',
        specPath,
        currentRetryNumber: 0,
        testId: 'r1',
        pathVariables: { os: 'linux', browser: 'electron' },
      }),
    ).toEqual({
      screenshotPath:
        '__cp-visual-regression-diff_snapshots__/{win_system_root_path}/C/images/dir/some-title_#0.actual.png',
      title: 'some-title_#0.actual',
    });
  });
});

describe('cleanupImagesTask', () => {
  describe('when env is set', () => {
    const generateUsedScreenshotPath = async (projectRoot: string) => {
      const screenshotPathWithPrefix = generateScreenshotPath({
        titleFromOptions: 'some-file',
        imagesPath: 'images',
        specPath: 'some/spec/path',
        currentRetryNumber: 0,
        testId: 'r1',
        pathVariables: { os: 'linux', browser: 'electron' },
      });
      return path.join(
        projectRoot,
        screenshotPathWithPrefix.substring(
          IMAGE_SNAPSHOT_PREFIX.length + path.sep.length,
        ),
      );
    };

    it('does not remove non-plugin PNG files', async () => {
      const { path: projectRoot } = await dir();
      // write a plain PNG without plugin metadata
      const plainPngPath = path.join(projectRoot, 'plain.png');
      await writeTmpFixture(plainPngPath, oldImgFixture);
      // overwrite metadata to remove plugin marker
      const { promises: fsp } = await import('fs');
      await fsp.writeFile(
        plainPngPath,
        Buffer.from([
          137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0,
          1, 0, 0, 0, 1, 8, 2, 0, 0, 0, 144, 119, 83, 222, 0, 0, 0, 12, 73, 68,
          65, 84, 8, 215, 99, 248, 207, 192, 0, 0, 0, 2, 0, 1, 226, 33, 188, 51,
          0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130,
        ]),
      );

      cleanupImagesTask({
        projectRoot,
        version: '13.17.0',
        env: { pluginVisualRegressionCleanupUnusedImages: true },
        testingType: 'e2e',
      } as unknown as Cypress.PluginConfigOptions);

      expect(existsSync(plainPngPath)).toBe(true);
    });

    describe('when no testingType is specified', () => {
      it('removes any unused plugin-generated screenshot', async () => {
        const { path: projectRoot } = await dir();
        const screenshotPath = await writeTmpFixture(
          path.join(projectRoot, 'some-file-2_#0.png'),
          oldImgFixture,
        );

        cleanupImagesTask({
          projectRoot,
          version: '13.17.0',
          env: { pluginVisualRegressionCleanupUnusedImages: true },
        } as unknown as Cypress.PluginConfigOptions);

        expect(existsSync(screenshotPath)).toBe(false);
      });
    });

    describe('when testing type does not match', () => {
      it('does not remove unused screenshot', async () => {
        const { path: projectRoot } = await dir();
        const screenshotPath = await writeTmpFixture(
          path.join(projectRoot, 'some-file-2_#0.png'),
          oldImgFixture,
        );

        cleanupImagesTask({
          projectRoot,
          version: '13.17.0',
          env: { pluginVisualRegressionCleanupUnusedImages: true },
          testingType: 'component',
        } as unknown as Cypress.PluginConfigOptions);

        expect(existsSync(screenshotPath)).toBe(true);
      });
    });

    describe('when testing type matches', () => {
      it('does not remove used screenshot', async () => {
        const { path: projectRoot } = await dir();
        const screenshotPath = await writeTmpFixture(
          await generateUsedScreenshotPath(projectRoot),
          oldImgFixture,
        );

        cleanupImagesTask({
          projectRoot,
          version: '13.17.0',
          env: { pluginVisualRegressionCleanupUnusedImages: true },
          testingType: 'e2e',
        } as unknown as Cypress.PluginConfigOptions);

        expect(existsSync(screenshotPath)).toBe(true);
      });

      it('removes unused screenshot', async () => {
        const { path: projectRoot } = await dir();
        const screenshotPath = await writeTmpFixture(
          path.join(projectRoot, 'some-file-2_#0.png'),
          oldImgFixture,
        );

        cleanupImagesTask({
          projectRoot,
          version: '13.17.0',
          env: { pluginVisualRegressionCleanupUnusedImages: true },
          testingType: 'e2e',
        } as unknown as Cypress.PluginConfigOptions);

        expect(existsSync(screenshotPath)).toBe(false);
      });
    });

    describe('with Cypress 15.10+ (expose API)', () => {
      it('reads pluginVisualRegressionCleanupUnusedImages from config.expose', async () => {
        const { path: projectRoot } = await dir();
        const screenshotPath = await writeTmpFixture(
          path.join(projectRoot, 'some-file-2_#0.png'),
          oldImgFixture,
        );

        cleanupImagesTask({
          projectRoot,
          version: '15.10.0',
          expose: { pluginVisualRegressionCleanupUnusedImages: true },
          env: {},
          testingType: 'e2e',
        } as unknown as Cypress.PluginConfigOptions);

        expect(existsSync(screenshotPath)).toBe(false);
      });

      it('does not remove images when expose flag is not set', async () => {
        const { path: projectRoot } = await dir();
        const screenshotPath = await writeTmpFixture(
          path.join(projectRoot, 'some-file-2_#0.png'),
          oldImgFixture,
        );

        cleanupImagesTask({
          projectRoot,
          version: '15.10.0',
          expose: {},
          env: {},
          testingType: 'e2e',
        } as unknown as Cypress.PluginConfigOptions);

        expect(existsSync(screenshotPath)).toBe(true);
      });
    });
  });
});

describe('approveImageTask', () => {
  let newImgPath: string;
  let oldImgPath: string;
  let diffImgPath: string;

  beforeEach(() =>
    withFile(async ({ path }) => {
      oldImgPath = path;
      newImgPath = `${oldImgPath}.actual`;
      await fs.writeFile(newImgPath, newFileContent);
      diffImgPath = `${oldImgPath}.diff`;
      await fs.writeFile(diffImgPath, '');
    }),
  );
  afterEach(async () => {
    if (existsSync(diffImgPath)) await fs.unlink(diffImgPath);
    if (existsSync(newImgPath)) await fs.unlink(newImgPath);
  });

  it('removes diff image and replaces old with new', async () => {
    await approveImageTask({}, { img: newImgPath });

    expect((await fs.readFile(oldImgPath)).toString()).toBe(newFileContent);
    expect(existsSync(newImgPath)).toBe(false);
    expect(existsSync(diffImgPath)).toBe(false);
  });

  it('writes to imgOld path when provided', async () => {
    const { path: customOldPath } = await file();
    await approveImageTask({}, { img: newImgPath, imgOld: customOldPath });

    expect((await fs.readFile(customOldPath)).toString()).toBe(newFileContent);
    expect(existsSync(newImgPath)).toBe(false);
  });
});

describe('compareImagesTask', () => {
  describe('when images should be updated', () => {
    describe('when old screenshot exists', () => {
      it('resolves with a success message', async () =>
        expect(
          compareImagesTask(
            { testingType: 'e2e' },
            await generateConfig({ updateImages: true }),
          ),
        ).resolves.toEqual({
          error: false,
          message: 'Baseline image was replaced with the actual screenshot.',
          imgDiff: 0,
          imgDiffBase64: '',
          imgNewBase64: '',
          imgOldBase64: '',
          maxDiffThreshold: 0.5,
        }));
    });
  });

  describe('when updateImages is failures-only', () => {
    describe('when images differ beyond threshold', () => {
      it('updates baseline and resolves with success message', async () => {
        const cfg = await generateConfig({
          updateImages: 'failures-only',
          maxDiffThreshold: 0,
        });
        const result = await compareImagesTask({ testingType: 'e2e' }, cfg);

        expect(result).toMatchObject({
          error: false,
          message: expect.stringContaining(
            'Baseline image was replaced with the actual screenshot.',
          ),
        });
        expect(existsSync(cfg.imgOld)).toBe(true);
        expect(existsSync(cfg.imgNew)).toBe(false);
      });
    });

    describe('when images are within threshold', () => {
      it('resolves with a success message without updating', async () => {
        const cfg = await generateConfig({
          updateImages: 'failures-only',
          maxDiffThreshold: 0.5,
        });
        await writeTmpFixture(cfg.imgNew, oldImgFixture);
        const result = await compareImagesTask({ testingType: 'e2e' }, cfg);

        expect(result).toMatchObject({ error: false });
        expect(existsSync(cfg.imgNew)).toBe(false);
      });
    });
  });

  describe("when images shouldn't be updated", () => {
    describe("when old screenshot doesn't exist", () => {
      it('resolves with a success message', async () => {
        const cfg = await generateConfig({ updateImages: false });
        await fs.unlink(cfg.imgOld);

        await expect(
          compareImagesTask({ testingType: 'e2e' }, cfg),
        ).resolves.toEqual({
          error: false,
          message: 'Baseline image was created from the actual screenshot.',
          imgDiff: 0,
          imgDiffBase64: '',
          imgNewBase64: '',
          imgOldBase64: '',
          maxDiffThreshold: 0.5,
        });
      });

      describe('when createMissingImages=false', () => {
        it('rejects with error message', async () => {
          const cfg = await generateConfig({
            updateImages: false,
            createMissingImages: false,
          });
          await fs.unlink(cfg.imgOld);

          await expect(
            compareImagesTask({ testingType: 'e2e' }, cfg),
          ).resolves.toEqual({
            error: true,
            // relative to the project root, which is the working directory here
            message: `Baseline image is missing at path: "${path
              .relative(process.cwd(), cfg.imgOld)
              .split(path.sep)
              .join(
                '/',
              )}". Provide a baseline image or enable "createMissingImages" option in plugin configuration.`,
            imgDiff: 0,
            imgDiffBase64: '',
            imgNewBase64: '',
            imgOldBase64: '',
            maxDiffThreshold: 0.5,
          });
        });
      });
    });

    describe('when old screenshot exists', () => {
      describe('when new image has different resolution', () => {
        it('counts anti-aliased pixels as well with includeAA: true (the 4.x default)', async () => {
          const cfg = await generateConfig({
            updateImages: false,
            diffConfig: { includeAA: true },
          });

          await expect(
            compareImagesTask({ testingType: 'e2e' }, cfg),
          ).resolves.toMatchObject({
            error: true,
            imgDiff: expect.closeTo(0.7104309392265193, 10),
            message: expect.stringContaining(
              '32147 pixels (71%) differ; the limit is 50%.',
            ),
          });
        });

        it('says what changed, and nothing with analysis: false', async () => {
          const described = await compareImagesTask(
            { testingType: 'e2e' },
            await generateConfig({ updateImages: false }),
          );
          expect(described?.description).toBe(
            'The screenshot is 125 px wider and 56 px taller than the baseline.',
          );

          const plain = await compareImagesTask(
            { testingType: 'e2e' },
            await generateConfig({ updateImages: false, analysis: false }),
          );
          expect(plain?.description).toBeUndefined();
          expect(plain?.message).toMatch(/actual 250x181\)\.$/);
        });

        it('resolves with an error message and images padded to the same size', async () => {
          const cfg = await generateConfig({ updateImages: false });

          const result = await compareImagesTask({ testingType: 'e2e' }, cfg);

          expect(result).toMatchObject({
            error: true,
            // lower than with includeAA: true (0.7104…): anti-aliased edges are skipped
            imgDiff: expect.closeTo(0.6858121546961325, 10),
            message:
              '31033 pixels (68.6%) differ; the limit is 50%. Both images were padded to the same size (baseline 125x125, actual 250x181). The screenshot is 125 px wider and 56 px taller than the baseline.',
            maxDiffThreshold: 0.5,
          });
          const paddedSize = { width: 250, height: 181 };
          const {
            imgNewBase64 = '',
            imgOldBase64 = '',
            imgDiffBase64 = '',
          } = result ?? {};
          expect(await pngSize(imgNewBase64)).toEqual(paddedSize);
          expect(await pngSize(imgOldBase64)).toEqual(paddedSize);
          expect(await pngSize(imgDiffBase64)).toEqual(paddedSize);
          // diff image is written next to the kept .actual.png
          expect(
            existsSync(cfg.imgNew.replace('.actual.png', '.diff.png')),
          ).toBe(true);
        });
      });

      describe('when new image is exactly the same as old one', () => {
        it('resolves with a success message and the original images', async () => {
          const cfg = await generateConfig({ updateImages: false });
          await writeTmpFixture(cfg.imgNew, oldImgFixture);
          const imgOldBytes = readFileSync(cfg.imgOld);

          const result = await compareImagesTask({ testingType: 'e2e' }, cfg);

          expect(result).toMatchObject({
            error: false,
            imgDiff: 0,
            message: 'Identical to the baseline.',
            maxDiffThreshold: 0.5,
          });
          const {
            imgNewBase64 = '',
            imgOldBase64 = '',
            imgDiffBase64 = '',
          } = result ?? {};
          // same-size images are passed through as-is, without re-encoding:
          // the baseline bytes verbatim, the new image as stamped on disk
          expect(imgOldBase64).toBe(imgOldBytes.toString('base64'));
          const imgNewPNG = Buffer.from(imgNewBase64, 'base64');
          expect(isImageGeneratedByPlugin(imgNewPNG)).toBe(true);
          expect(await pngSize(imgNewBase64)).toEqual({
            width: 125,
            height: 125,
          });
          expect(await pngSize(imgDiffBase64)).toEqual({
            width: 125,
            height: 125,
          });
          expect(existsSync(cfg.imgNew)).toBe(false);
        });
      });
    });
  });
  describe('plugin metadata (FRSOURCE_CPVRD_V) on generated files', () => {
    it('keeps a stamped .actual.png when comparison fails', async () => {
      const cfg = await generateConfig({
        updateImages: false,
        maxDiffThreshold: 0,
      });
      await writeUnstampedFixture(cfg.imgNew, newImgFixture);
      expect(isImageGeneratedByPlugin(readFileSync(cfg.imgNew))).toBe(false);

      const result = await compareImagesTask({ testingType: 'component' }, cfg);

      expect(result).toMatchObject({ error: true });
      expect(existsSync(cfg.imgNew)).toBe(true);
      const actualPng = readFileSync(cfg.imgNew);
      expect(isImageGeneratedByPlugin(actualPng)).toBe(true);
      expect(getPNGMetadata(actualPng)?.testingType).toBe('component');
    });

    // regression test for https://github.com/pixsame/pixsame/issues/322
    it('does not rewrite a baseline that was created from an approved .actual.png', async () => {
      // approveImageTask derives the .diff path from the .actual suffix, so use real-looking names
      const { path: tmpDir } = await dir();
      const cfg = await generateConfig({
        updateImages: false,
        maxDiffThreshold: 0,
        imgNew: await writeUnstampedFixture(
          path.join(tmpDir, 'shot.actual.png'),
          newImgFixture,
        ),
        imgOld: await writeTmpFixture(
          path.join(tmpDir, 'shot.png'),
          oldImgFixture,
        ),
      });

      // 1. comparison fails and leaves .actual.png behind
      expect(
        await compareImagesTask({ testingType: 'e2e' }, cfg),
      ).toMatchObject({ error: true });
      // 2. user approves it (GUI "Replace image" button or manual rename)
      await approveImageTask({}, { img: cfg.imgNew, imgOld: cfg.imgOld });
      const baselineAfterApprove = readFileSync(cfg.imgOld);
      expect(isImageGeneratedByPlugin(baselineAfterApprove)).toBe(true);

      // 3. next run produces the very same screenshot
      await writeUnstampedFixture(cfg.imgNew, newImgFixture);
      expect(
        await compareImagesTask({ testingType: 'e2e' }, cfg),
      ).toMatchObject({ error: false, imgDiff: 0 });

      // baseline must be left untouched byte-for-byte, .actual.png removed
      expect(readFileSync(cfg.imgOld).equals(baselineAfterApprove)).toBe(true);
      expect(existsSync(cfg.imgNew)).toBe(false);
    });

    describe.each([
      {
        name: 'createMissingImages',
        cfgOverrides: { updateImages: false as const },
        removeBaseline: true,
      },
      {
        name: 'updateImages: true',
        cfgOverrides: { updateImages: true as const },
        removeBaseline: false,
      },
      {
        name: "updateImages: 'failures-only'",
        cfgOverrides: {
          updateImages: 'failures-only' as const,
          maxDiffThreshold: 0,
        },
        removeBaseline: false,
      },
    ])(
      'when baseline is written via $name',
      ({ cfgOverrides, removeBaseline }) => {
        it('stamps the new baseline', async () => {
          const cfg = await generateConfig(cfgOverrides);
          await writeUnstampedFixture(cfg.imgNew, newImgFixture);
          if (removeBaseline) await fs.unlink(cfg.imgOld);

          expect(
            await compareImagesTask({ testingType: 'e2e' }, cfg),
          ).toMatchObject({ error: false });

          expect(existsSync(cfg.imgNew)).toBe(false);
          const baseline = readFileSync(cfg.imgOld);
          expect(isImageGeneratedByPlugin(baseline)).toBe(true);
          expect(getPNGMetadata(baseline)?.testingType).toBe('e2e');
        });
      },
    );
  });

  describe('stale .diff.png from an earlier failed run', () => {
    // real-looking names, so the `.diff.png` sibling is derived like in production
    const shotConfig = async (overrides: Partial<CompareImagesCfg> = {}) => {
      const { path: shots } = await dir();
      const imgNew = path.join(shots, 'home renders_#0.actual.png');
      const cfg = await generateConfig({
        imgNew: await writeTmpFixture(imgNew, oldImgFixture),
        imgOld: await writeTmpFixture(
          path.join(shots, 'home renders_#0.png'),
          oldImgFixture,
        ),
        ...overrides,
      });
      const stale = imgNew.replace('.actual.png', '.diff.png');
      await fs.writeFile(stale, 'stale');
      return { cfg, stale };
    };

    it('is removed when the comparison passes', async () => {
      const { cfg, stale } = await shotConfig();
      await compareImagesTask({ testingType: 'e2e' }, cfg);
      expect(existsSync(stale)).toBe(false);
    });

    it('is removed when the baseline is updated', async () => {
      const { cfg, stale } = await shotConfig({ updateImages: true });
      await compareImagesTask({ testingType: 'e2e' }, cfg);
      expect(existsSync(stale)).toBe(false);
    });

    it("is removed when 'failures-only' replaces the baseline", async () => {
      const { cfg, stale } = await shotConfig({
        updateImages: 'failures-only',
        maxDiffThreshold: 0,
      });
      await fs.copyFile(path.join(fixturesPath, newImgFixture), cfg.imgNew);
      await compareImagesTask({ testingType: 'e2e' }, cfg);
      expect(existsSync(stale)).toBe(false);
    });

    it('is kept (overwritten) when the comparison fails', async () => {
      const { cfg, stale } = await shotConfig({ maxDiffThreshold: 0 });
      await fs.copyFile(path.join(fixturesPath, newImgFixture), cfg.imgNew);
      await compareImagesTask({ testingType: 'e2e' }, cfg);
      expect(existsSync(stale)).toBe(true);
      expect(readFileSync(stale).toString()).not.toBe('stale');
    });
  });
});

describe('run manifest', () => {
  const manifestConfig = async () => {
    const { path: projectRoot } = await dir();
    return {
      projectRoot,
      screenshotsFolder: path.join(projectRoot, 'cypress', 'screenshots'),
      testingType: 'e2e',
      version: '16.1.0',
      expose: {},
      env: {},
    } as Cypress.PluginConfigOptions;
  };
  const readEntries = (config: Cypress.PluginConfigOptions) =>
    (
      JSON.parse(
        readFileSync(getManifestPath(config) as string, 'utf8'),
      ) as Manifest
    ).entries;
  const entryTarget = {
    kind: 'browser',
    os: { name: 'linux' },
    arch: 'x64',
    browser: { name: 'electron', version: '130' },
    viewport: { width: 1000, height: 660 },
  };
  const entryOptions = {
    imagesPath: '{spec_path}/shots',
    createMissingImages: true,
    updateImages: false as const,
    forceDeviceScaleFactor: true,
    screenshotConfig: {},
  };
  // pixelmatch with the 4.x default includeAA: true (5.0 flips it to false)
  // v5 compares with includeAA: false, so anti-aliased edges are skipped (0.7104 with includeAA: true)
  const failingDiffRatio = expect.closeTo(0.6858, 3);
  // real-looking names, so `.diff.png` siblings are derived like in production
  const shotConfig = async (
    config: Cypress.PluginConfigOptions,
    overrides: Partial<CompareImagesCfg> = {},
    { sameImage = false, stampedBaseline = true } = {},
  ) => {
    const shots = path.join(config.projectRoot, 'cypress', 'e2e', 'shots');
    const imgNew = path.join(shots, 'home renders_#0.actual.png');
    const imgOld = path.join(shots, 'home renders_#0.png');
    await writeTmpFixture(imgNew, sameImage ? oldImgFixture : newImgFixture);
    if (stampedBaseline) await writeTmpFixture(imgOld, oldImgFixture);
    else await writeUnstampedFixture(imgOld, oldImgFixture);
    return generateConfig({
      imgNew,
      imgOld,
      specPath: 'cypress/e2e/home.cy.ts',
      testTitlePath: ['home', 'renders'],
      currentRetryNumber: 0,
      target: entryTarget,
      options: entryOptions,
      ...overrides,
    });
  };

  beforeEach(() => resetManifest({}, undefined, {}));

  it('keeps the entries in memory and writes no file when the config has no projectRoot', async () => {
    const cfg = await generateConfig({});
    await compareImagesTask({ testingType: 'e2e' }, cfg);
    expect(getManifestEntries()).toHaveLength(1);
    expect(existsSync(path.join(process.cwd(), 'cypress', 'screenshots'))).toBe(
      false,
    );
  });

  it.each([
    {
      name: 'passed',
      overrides: {},
      files: { sameImage: true },
      removeBaseline: false,
      expected: {
        status: 'passed',
        reason: 'identical',
        actualPath: null,
        diffPath: null,
        baselineWritten: false,
        diffRatio: 0,
        baselineSize: { width: 125, height: 125 },
      },
    },
    {
      name: 'failed',
      overrides: {},
      files: {},
      removeBaseline: false,
      expected: {
        status: 'failed',
        reason: 'above-limit',
        actualPath: '../e2e/shots/home renders_#0.actual.png',
        diffPath: '../e2e/shots/home renders_#0.diff.png',
        baselineWritten: false,
        diffRatio: failingDiffRatio,
        baselineSize: { width: 125, height: 125 },
      },
    },
    {
      name: "updated via 'failures-only'",
      overrides: {
        updateImages: 'failures-only' as const,
        maxDiffThreshold: 0,
      },
      files: {},
      removeBaseline: false,
      expected: {
        status: 'updated',
        reason: 'updated',
        actualPath: null,
        diffPath: null,
        baselineWritten: true,
        diffRatio: failingDiffRatio,
        baselineSize: { width: 125, height: 125 },
      },
    },
    {
      name: 'updated via updateImages: true',
      overrides: { updateImages: true as const },
      files: {},
      removeBaseline: false,
      expected: {
        status: 'updated',
        reason: 'updated',
        actualPath: null,
        diffPath: null,
        baselineWritten: true,
        diffRatio: 0,
        baselineSize: {},
      },
    },
    {
      name: 'created',
      overrides: {},
      files: {},
      removeBaseline: true,
      expected: {
        status: 'created',
        reason: 'created',
        actualPath: null,
        diffPath: null,
        baselineWritten: true,
        diffRatio: 0,
        baselineSize: {},
      },
    },
    {
      name: 'missing-baseline',
      overrides: { createMissingImages: false },
      files: {},
      removeBaseline: true,
      expected: {
        status: 'missing-baseline',
        reason: 'missing-baseline',
        actualPath: '../e2e/shots/home renders_#0.actual.png',
        diffPath: null,
        baselineWritten: false,
        diffRatio: 0,
        baselineSize: {},
      },
    },
  ])(
    'records a $name entry',
    async ({ overrides, files, removeBaseline, expected }) => {
      const config = await manifestConfig();
      const cfg = await shotConfig(config, overrides, files);
      if (removeBaseline) await fs.unlink(cfg.imgOld);

      const result = await compareImagesTask(config, cfg);

      const entries = readEntries(config);
      expect(entries).toHaveLength(1);
      expect(entries[0]).toEqual({
        name: 'home renders_#0',
        test: {
          // relative to the manifest file, in `cypress/screenshots`
          filePath: '../e2e/home.cy.ts',
          titlePath: ['home', 'renders'],
          retry: 0,
        },
        status: expected.status,
        comparison: {
          diffRatio: expected.diffRatio,
          maxDiffRatio: overrides.maxDiffThreshold ?? 0.5,
          colorThreshold: 0.1,
          colorMetric: 'yiq',
          engine: { name: 'pixelmatch' },
        },
        images: {
          baseline: {
            path: '../e2e/shots/home renders_#0.png',
            ...expected.baselineSize,
          },
          actual: {
            path: expected.actualPath,
            // a passed comparison discards the actual image and its size with it
            ...(expected.status !== 'passed' &&
              (files.sameImage
                ? { width: 125, height: 125 }
                : { width: 250, height: 181 })),
          },
          diff: { path: expected.diffPath },
        },
        baselineWritten: expected.baselineWritten,
        recordedAt: expect.any(String),
        target: entryTarget,
        // derived by the manifest builder from `target.browser`
        renderer: {
          backend: 'native',
          browser: 'electron',
          browserVersion: '130',
        },
        // hashed exactly when the file is on disk after the comparison
        hashes: {
          ...(existsSync(cfg.imgOld) && { baseline: expect.any(String) }),
          ...(expected.actualPath && { actual: expect.any(String) }),
          ...(expected.diffPath && { diff: expect.any(String) }),
        },
        message: result?.message,
        duration: expect.any(Number),
        // why the entry got its status, from the comparer
        extra: {
          visualRegressionCompare: expect.objectContaining({
            reason: expect.objectContaining({ code: expected.reason }),
          }),
          pixsame: {
            // the resolved matchImage options the browser side sent
            options: entryOptions,
            // what changed, for a comparison that found differences
            ...(expected.diffRatio && {
              analysis: expect.objectContaining({
                version: ANALYSIS_VERSION,
                label: 'size-change',
                description: expect.any(String),
              }),
            }),
          },
        },
      });
      // the manifest mirrors the disk
      expect(existsSync(cfg.imgNew)).toBe(expected.actualPath !== null);
      expect(existsSync(cfg.imgNew.replace('.actual.png', '.diff.png'))).toBe(
        expected.diffPath !== null,
      );
    },
  );

  it('reports a silently refreshed outdated baseline as passed + baselineWritten', async () => {
    const config = await manifestConfig();
    const cfg = await shotConfig(
      config,
      {},
      { sameImage: true, stampedBaseline: false },
    );

    await compareImagesTask(config, cfg);

    expect(readEntries(config)[0]).toMatchObject({
      status: 'passed',
      baselineWritten: true,
    });
    expect(isImageGeneratedByPlugin(readFileSync(cfg.imgOld))).toBe(true);
  });

  it('marks an entry approved after approveImageTask', async () => {
    const config = await manifestConfig();
    const cfg = await shotConfig(config);
    expect(await compareImagesTask(config, cfg)).toMatchObject({ error: true });

    await approveImageTask(config, {
      img: cfg.imgNew,
      imgOld: cfg.imgOld,
      specPath: 'cypress/e2e/home.cy.ts',
    });

    expect(readEntries(config)[0]).toMatchObject({
      name: 'home renders_#0',
      status: 'approved',
      baselineWritten: true,
      images: {
        baseline: { path: '../e2e/shots/home renders_#0.png' },
        actual: { path: null, width: 250, height: 181 },
        diff: { path: null },
      },
      target: entryTarget,
      extra: { pixsame: { options: entryOptions } },
    });
    expect(existsSync(cfg.imgNew)).toBe(false);
  });

  it('drops the entries of a spec when cleanupImagesTask runs for it', async () => {
    const config = await manifestConfig();
    await compareImagesTask(config, await shotConfig(config));

    cleanupImagesTask(config, { specPath: 'cypress/e2e/other.cy.ts' });
    expect(readEntries(config)).toHaveLength(1);

    cleanupImagesTask(config, { specPath: 'cypress/e2e/home.cy.ts' });
    expect(readEntries(config)).toHaveLength(0);
  });
});

describe('doesFileExistsTask', () => {
  it('checks whether file exists', () => {
    expect(doesFileExistTask({ path: 'some/random/path' })).toBe(false);
    expect(
      doesFileExistTask({ path: path.join(fixturesPath, oldImgFixture) }),
    ).toBe(true);
  });
});

describe('pendingDiffs tasks', () => {
  const record = {
    title: 'test title',
    imgPath: 'some/path.png',
    imgOldPath: 'some/old.png',
    imgNewBase64: 'newbase64',
    imgOldBase64: 'oldbase64',
    imgDiffBase64: 'diffbase64',
    message: 'images differ',
  };

  beforeEach(() => {
    clearPendingDiffsTask();
  });

  it('recordPendingDiffTask adds record and returns count', () => {
    expect(recordPendingDiffTask(record)).toBe(1);
    expect(recordPendingDiffTask(record)).toBe(2);
  });

  it('getPendingDiffsTask returns all recorded diffs', () => {
    recordPendingDiffTask(record);
    recordPendingDiffTask({ ...record, title: 'other' });
    const diffs = getPendingDiffsTask();
    expect(diffs).toHaveLength(2);
    expect(diffs[0]).toEqual(record);
    expect(diffs[1].title).toBe('other');
  });

  it('clearPendingDiffsTask empties the list and returns null', () => {
    recordPendingDiffTask(record);
    expect(clearPendingDiffsTask()).toBeNull();
    expect(getPendingDiffsTask()).toHaveLength(0);
  });
});

describe('compareImagesTask with an old baseline', () => {
  const layout = {
    size: { width: 250, height: 181 },
    count: 1,
    root: { tag: 'html', rect: [0, 0, 250, 181], kids: [] },
  } as unknown as CompareImagesCfg['layout'];
  const spy = () => vi.spyOn(process.stderr, 'write').mockReturnValue(true);

  it('flags a baseline that has no layout and tells the terminal once', async () => {
    resetOldBaselineNotice();
    const write = spy();
    const first = await compareImagesTask(
      { testingType: 'e2e' },
      await generateConfig({ layout }),
    );
    const second = await compareImagesTask(
      { testingType: 'e2e' },
      await generateConfig({ layout }),
    );
    expect(first?.oldBaseline).toBe(true);
    expect(second?.oldBaseline).toBe(true);
    const told = write.mock.calls.filter(([text]) =>
      String(text).includes('saved before page layouts were recorded'),
    );
    expect(told).toHaveLength(1);
    expect(String(told[0][0])).toContain('npx pixsame baselines --update');
    write.mockRestore();
  });

  it('says nothing when the baseline was replaced, when there is no layout or no baseline', async () => {
    resetOldBaselineNotice();
    const write = spy();
    const replaced = await compareImagesTask(
      { testingType: 'e2e' },
      await generateConfig({ layout, updateImages: true }),
    );
    const noLayout = await compareImagesTask(
      { testingType: 'e2e' },
      await generateConfig({}),
    );
    const cfg = await generateConfig({ layout });
    await fs.rm(cfg.imgOld);
    const noBaseline = await compareImagesTask({ testingType: 'e2e' }, cfg);
    for (const result of [replaced, noLayout, noBaseline])
      expect(result).not.toHaveProperty('oldBaseline');
    expect(write).not.toHaveBeenCalled();
    write.mockRestore();
  });
});
