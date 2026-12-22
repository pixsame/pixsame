import path from 'path';
import {
  test as base,
  type Fixtures,
  type Locator,
  type LocatorScreenshotOptions,
  type Page,
  type PageScreenshotOptions,
  type PlaywrightTestArgs,
  type PlaywrightTestOptions,
  type PlaywrightWorkerArgs,
  type PlaywrightWorkerOptions,
  type TestInfo,
} from '@playwright/test';
import type { Comparer } from 'visual-regression-compare' with {
  'resolution-mode': 'import',
};
import type { ManifestWriter } from 'visual-regression-manifest';
import {
  compareImages,
  createComparison,
  type CompareStatus,
  type PixelmatchOptions,
} from './compare';
import { DEFAULT_IMAGES_PATH, FILE_SUFFIX } from './constants';
import { toPosix } from './fs.utils';
import {
  createManifestWriter,
  manifestPathFor,
  rendererFor,
  targetPlatformFor,
  toManifestOptions,
} from './manifest.utils';
import { environmentFor } from './environment.utils';
import { captureLayout } from './layout';
import {
  pathVariablesFor,
  resolveImagesDir,
  ScreenshotNamer,
} from './screenshotPath';
import { oldBaselinesNotice } from './notice.utils';
import { updateImagesFromEnv } from './update.utils';

const REVIEW_COMMAND = 'npx pixsame review';
export type MatchImageOptions = {
  /**
   * Where baselines live. Relative paths resolve against Playwright's
   * `rootDir`. Tokens: `{spec_path}` (directory of the test file, whole
   * segment only), `{platform}` (`{os}-{browser}`), `{os}`, `{browser}`.
   * @default '{spec_path}/__image_snapshots__'
   */
  imagesPath?: string;
  /** Maximum share of differing pixels, 0..1. @default 0.01 */
  maxDiffThreshold?: number;
  /** pixelmatch options; `includeAA: false` unless overridden. @default {} */
  diffConfig?: PixelmatchOptions;
  /** Create the baseline from the first screenshot instead of failing. @default true */
  createMissingImages?: boolean;
  /** `true` overwrites every baseline, `'failures-only'` only the ones that failed. @default false */
  updateImages?: boolean | 'failures-only';
  /** Screenshot name; defaults to the test's title path joined with spaces. */
  title?: string;
  /** Compare against this file instead of the derived baseline path (never token-expanded). */
  matchAgainstPath?: string;
  /** Passed to `page.screenshot()` / `locator.screenshot()`. */
  screenshotConfig?: PageScreenshotOptions & LocatorScreenshotOptions;
  /** Disables CSS animations and hides the caret for the screenshot. @default true */
  deterministicRendering?: boolean;
  /**
   * Describe what changed when a comparison finds differences (changed areas,
   * a layout shift, rendering noise). It never changes whether the comparison
   * passes. @default true
   */
  analysis?: boolean;
};

export type VisualRegressionOptions = MatchImageOptions;

export type MatchImageResult = {
  status: CompareStatus;
  message: string;
  /** Share of differing pixels, or `undefined` when nothing was compared. */
  diffValue: number | undefined;
  /** Baseline path. */
  imgPath: string;
  /** `.actual.png` path (only exists on disk for failures). */
  imgNewPath: string;
  /** `.diff.png` path (only exists on disk for failures). */
  imgDiffPath: string;
  imgNew: Buffer | undefined;
  img: Buffer | undefined;
  imgDiff: Buffer | undefined;
};

export type MatchImage = (
  target?: Page | Locator,
  options?: MatchImageOptions,
) => Promise<MatchImageResult>;

export type VisualRegressionTestFixtures = {
  /** Global `matchImage` defaults, set through `use` in `playwright.config`. */
  visualRegression: VisualRegressionOptions;
  /** Takes a screenshot of the page (or a locator) and compares it with its baseline. */
  matchImage: MatchImage;
};

export type VisualRegressionWorkerFixtures = {
  /**
   * Where the run manifest goes (relative paths resolve against `rootDir`);
   * `false` disables it. Every worker process writes its own file, so a
   * configured `reports/run.json` becomes `reports/run.w0.json`,
   * `reports/run.w1.json`, ... (`w<workerIndex>`, unique per process even
   * when Playwright restarts a worker after a failure).
   * @default '<outputDir>/visual-regression-manifest.playwright.w<workerIndex>.json'
   */
  visualRegressionManifestPath: string | false | undefined;
  /** The worker's manifest writer from `visual-regression-manifest`; `null` when disabled. */
  visualRegressionManifest: ManifestWriter | null;
  /** The worker's `visual-regression-compare` comparer; records into `visualRegressionManifest`. */
  visualRegressionComparer: Comparer;
};

const withDefaults = (
  globals: VisualRegressionOptions,
  options: MatchImageOptions,
) => {
  const merged = { ...globals, ...options };
  return {
    imagesPath: merged.imagesPath ?? DEFAULT_IMAGES_PATH,
    maxDiffThreshold: merged.maxDiffThreshold ?? 0.01,
    diffConfig: merged.diffConfig ?? {},
    createMissingImages: merged.createMissingImages ?? true,
    // the environment wins: the `pixsame` CLI refreshes baselines for a single run
    updateImages: updateImagesFromEnv() ?? merged.updateImages ?? false,
    title: merged.title,
    matchAgainstPath: merged.matchAgainstPath,
    screenshotConfig: merged.screenshotConfig ?? {},
    deterministicRendering: merged.deterministicRendering ?? true,
    analysis: merged.analysis ?? true,
  };
};

export const visualRegressionFixtures: Fixtures<
  VisualRegressionTestFixtures,
  VisualRegressionWorkerFixtures,
  PlaywrightTestArgs & PlaywrightTestOptions,
  PlaywrightWorkerArgs & PlaywrightWorkerOptions
> = {
  visualRegression: [{}, { option: true }],
  visualRegressionManifestPath: [undefined, { option: true, scope: 'worker' }],

  visualRegressionManifest: [
    async (
      { browser, browserName, headless, visualRegressionManifestPath },
      use,
      workerInfo,
    ) => {
      const { config, project, parallelIndex, workerIndex } = workerInfo;
      const manifestPath = manifestPathFor(visualRegressionManifestPath, {
        rootDir: config.rootDir,
        outputDir: project.outputDir,
        workerIndex,
      });
      const options = {
        ...((project.use as { visualRegression?: VisualRegressionOptions })
          .visualRegression ?? {}),
        ...(visualRegressionManifestPath !== undefined && {
          manifestPath: visualRegressionManifestPath,
        }),
      };
      const writer = manifestPath
        ? createManifestWriter(manifestPath, {
            config,
            project,
            parallelIndex,
            workerIndex,
            browser: {
              name: browserName,
              version: browser.version(),
              headless,
            },
            options,
          })
        : null;
      await use(writer);
    },
    { scope: 'worker' },
  ],

  visualRegressionComparer: [
    async ({ visualRegressionManifest }, use, workerInfo) => {
      const comparer = await createComparison(visualRegressionManifest, {
        rootDir: workerInfo.config.rootDir,
      });
      await use(comparer);
      await comparer.close();
    },
    { scope: 'worker' },
  ],

  matchImage: async (
    {
      page,
      browser,
      browserName,
      headless,
      visualRegression,
      visualRegressionComparer,
    },
    use,
    testInfo: TestInfo,
  ) => {
    const namer = new ScreenshotNamer();
    const rootDir = testInfo.config.rootDir;
    const specPath = toPosix(path.relative(rootDir, testInfo.file));
    const renderer = rendererFor(browserName, browser.version());
    const env = environmentFor(renderer);
    const targetPlatform = targetPlatformFor();

    await use(async (target = page, options = {}) => {
      const cfg = withDefaults(visualRegression, options);
      const dir = resolveImagesDir({
        imagesPath: cfg.imagesPath,
        specPath,
        rootDir,
        pathVariables: pathVariablesFor(browserName),
      });
      const title = cfg.title ?? testInfo.titlePath.slice(1).join(' ');
      const name = namer.next(dir, title);
      const actualPath = path.join(dir, `${name}${FILE_SUFFIX.actual}.png`);
      const baselinePath = cfg.matchAgainstPath
        ? path.resolve(rootDir, cfg.matchAgainstPath)
        : path.join(dir, `${name}.png`);

      const imgNew = await target.screenshot({
        ...(cfg.deterministicRendering && {
          animations: 'disabled',
          caret: 'hide',
        }),
        ...cfg.screenshotConfig,
      });
      const viewport = page.viewportSize() ?? undefined;
      const layout =
        cfg.analysis === false
          ? undefined
          : await captureLayout({
              page,
              target,
              png: imgNew,
              fullPage: cfg.screenshotConfig.fullPage,
              clip: cfg.screenshotConfig.clip,
              env,
            });
      const result = await compareImages(
        {
          imgNew,
          actualPath,
          baselinePath,
          createMissingImages: cfg.createMissingImages,
          updateImages: cfg.updateImages,
          maxDiffThreshold: cfg.maxDiffThreshold,
          diffConfig: cfg.diffConfig,
          analysis: cfg.analysis,
          layout,
          name,
          test: {
            filePath: testInfo.file,
            titlePath: testInfo.titlePath.slice(1),
            retry: testInfo.retry,
          },
          target: {
            kind: 'browser',
            ...targetPlatform,
            browser: {
              name: browserName,
              version: browser.version(),
              headless,
            },
            ...(viewport && { viewport }),
          },
          extra: { pixsame: { options: toManifestOptions(cfg) } },
          entry: { renderer },
        },
        visualRegressionComparer,
      );

      if (result.oldBaseline) {
        const notice = oldBaselinesNotice(testInfo.project.outputDir);
        if (notice) {
          // the terminal, and the HTML report on the test that met it first
          process.stderr.write(`[pixsame] ${notice}\n`);
          testInfo.annotations.push({ type: 'pixsame', description: notice });
        }
      }

      const matchImageResult: MatchImageResult = {
        status: result.status,
        message: result.message,
        diffValue: result.imgOld ? result.diffRatio : undefined,
        imgPath: baselinePath,
        imgNewPath: actualPath,
        imgDiffPath: result.diffPath,
        imgNew: result.imgNew,
        img: result.imgOld,
        imgDiff: result.imgDiff,
      };

      if (result.error) {
        // Playwright's HTML report and UI mode group image attachments named
        // `<name>-expected.png`, `-actual.png` and `-diff.png` into their own
        // viewer (diff, actual, expected, side by side, slider)
        const attach = (
          kind: 'expected' | 'actual' | 'diff' | 'changes',
          body?: Buffer,
        ) =>
          body &&
          testInfo.attach(`${name}-${kind}.png`, {
            body,
            contentType: 'image/png',
          });
        // one after another, so the report lists them in a stable order
        await attach('expected', result.imgOld);
        await attach('actual', result.imgNew ?? imgNew);
        await attach('diff', result.imgDiff);
        // the screenshot with each change numbered on it, and the list the
        // numbers belong to: the report can show a picture and a text
        await attach('changes', result.imgChanges);
        if (result.pins && result.pins.pins.length + result.pins.rest.length)
          await testInfo.attach('pixsame: what changed', {
            body: [
              ...result.pins.pins.map(
                ({ number, text }) => `${number}. ${text}`,
              ),
              ...result.pins.rest.map((text) => `- ${text}`),
            ].join('\n'),
            contentType: 'text/plain',
          });
        // the report cannot host a button, but it gives text attachments a
        // copy button: one click to the command that reviews and replaces
        await testInfo.attach('pixsame: review and replace baselines', {
          body: REVIEW_COMMAND,
          contentType: 'text/plain',
        });
        throw new Error(`[${name}] ${result.message}`);
      }
      return matchImageResult;
    });
  },
};

export const test = base.extend<
  VisualRegressionTestFixtures,
  VisualRegressionWorkerFixtures
>(visualRegressionFixtures);

export { expect } from '@playwright/test';
