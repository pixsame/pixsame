import path from 'node:path';
import {
  OLD_BASELINES_NOTICE,
  type Environment,
  type Layout,
} from '@pixsame/analysis';
import type { Comparer } from 'visual-regression-compare';
import type { ManifestRenderer } from 'visual-regression-manifest';
import { compareImages } from './compare.js';
import { DEFAULT_IMAGES_PATH, FILE_SUFFIX } from './constants.js';
import { toPosix } from './fs.utils.js';
import { targetPlatform, toManifestOptions } from './manifest.utils.js';
import { resolveImagesDir, screenshotName } from './screenshotPath.js';
import type {
  LayoutPayload,
  MatchImagePayload,
  MatchImageResponse,
  VisualRegressionOptions,
} from './types.js';
import { updateImagesFromEnv } from './update.utils.js';

const REVIEW_COMMAND = 'npx pixsame review';

/** The global options with the options of one call on top, and the defaults for the rest. */
export const withDefaults = (
  globals: VisualRegressionOptions,
  options: MatchImagePayload['options'],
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
    screenshotConfig: (merged.screenshotConfig ?? {}) as Record<
      string,
      unknown
    >,
    analysis: merged.analysis ?? true,
  };
};

/** Width in pixels of a PNG, from its header. */
const pngWidth = (png: Buffer): number | undefined =>
  png.length >= 24 && png.readUInt32BE(12) === 0x49484452
    ? png.readUInt32BE(16)
    : undefined;

/** The layout snapshot of the browser with what only this side knows: the scale of the image and what rendered it. */
export const toLayout = (
  payload: LayoutPayload | undefined,
  png: Buffer,
  env: Environment,
): Layout | undefined => {
  const imageWidth = pngWidth(png);
  if (!payload || !imageWidth || !(payload.size.width > 0)) return undefined;
  return {
    env,
    size: payload.size,
    // measured from the image: the device scale factor shows up here
    scale: imageWidth / payload.size.width,
    count: payload.count,
    root: payload.root,
  };
};

/** What renders the screenshots of a project, for the analysis. */
export const environmentFor = (
  renderer: ManifestRenderer,
  platform: string = process.platform,
): Environment => ({
  os: platform,
  ...(renderer.browser && { browser: renderer.browser }),
  ...(renderer.browserVersion && { browserVersion: renderer.browserVersion }),
});

/** What one `matchImage` call needs from the Vitest project it runs in. */
export type MatchImageEnv = {
  /** The Vitest project's `root`. */
  rootDir: string;
  /** Absolute path of the test file. */
  testPath: string;
  browser: { name: string; version?: string; headless: boolean };
  /** The Vitest project's name; empty for an unnamed project. */
  projectName: string;
  renderer: ManifestRenderer;
  comparer: Comparer;
  /** The options passed to the plugin. */
  globals: VisualRegressionOptions;
  /** Throws when the browser side may not read or write this path. */
  assertAccess: (file: string) => void;
  /** Runs `job` after the earlier jobs of the same key are done. */
  serialize: <T>(key: string, job: () => Promise<T>) => Promise<T>;
  /** Called for a baseline that has no page layout; tells the user once per run. */
  onOldBaseline: (notice: string) => void;
};

/**
 * Compares one screenshot the browser side took with its baseline and says
 * what `matchImage` returns or throws. Everything a test runner's process has
 * to do for a comparison happens here: the paths, the files, the manifest.
 */
export const runMatchImage = async (
  env: MatchImageEnv,
  payload: MatchImagePayload,
): Promise<MatchImageResponse> => {
  const cfg = withDefaults(env.globals, payload.options);
  const { rootDir } = env;
  const dir = resolveImagesDir({
    imagesPath: cfg.imagesPath,
    specPath: toPosix(path.relative(rootDir, env.testPath)),
    rootDir,
    pathVariables: {
      os: process.platform,
      browser: env.browser.name,
      project: env.projectName || env.browser.name,
    },
  });
  const name = screenshotName(payload.title, payload.index);
  const actualPath = path.join(dir, `${name}${FILE_SUFFIX.actual}.png`);
  const baselinePath = cfg.matchAgainstPath
    ? path.resolve(rootDir, cfg.matchAgainstPath)
    : path.join(dir, `${name}.png`);
  if (path.extname(baselinePath).toLowerCase() !== '.png')
    throw new Error(
      `[pixsame] matchAgainstPath has to point to a .png file, got "${cfg.matchAgainstPath}".`,
    );
  // the paths come from test code that runs in the browser
  env.assertAccess(actualPath);
  env.assertAccess(baselinePath);

  const imgNew = Buffer.from(payload.screenshot, 'base64');
  const layout =
    cfg.analysis === false
      ? undefined
      : toLayout(payload.layout, imgNew, environmentFor(env.renderer));

  // Browser instances and test files run at the same time in one process:
  // two comparisons of one baseline must not read and write it at once.
  const result = await env.serialize(baselinePath, () =>
    compareImages(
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
          filePath: env.testPath,
          titlePath: payload.titlePath,
          retry: payload.retry,
        },
        target: {
          kind: 'browser',
          ...targetPlatform(),
          browser: {
            name: env.browser.name,
            ...(env.browser.version && { version: env.browser.version }),
            headless: env.browser.headless,
          },
          viewport: payload.viewport,
        },
        // two instances of one browser (say, two viewports) are told apart by name
        ...(env.projectName &&
          env.projectName !== env.browser.name && {
            variant: env.projectName,
          }),
        extra: { pixsame: { options: toManifestOptions(cfg) } },
        entry: { renderer: env.renderer },
      },
      env.comparer,
    ),
  );

  if (result.oldBaseline) env.onOldBaseline(OLD_BASELINES_NOTICE);

  const relative = (file: string) => toPosix(path.relative(rootDir, file));
  return {
    name,
    error: result.error,
    status: result.status,
    message:
      result.status === 'failed'
        ? [
            result.message,
            `Baseline: ${relative(baselinePath)}`,
            `Actual: ${relative(actualPath)}`,
            `Diff: ${relative(result.diffPath)}`,
            `Review and replace baselines: ${REVIEW_COMMAND}`,
          ].join('\n')
        : result.message,
    diffValue: result.imgOld ? result.diffRatio : undefined,
    imgPath: baselinePath,
    imgNewPath: actualPath,
    imgDiffPath: result.diffPath,
  };
};
