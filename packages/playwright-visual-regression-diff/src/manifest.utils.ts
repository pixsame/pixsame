import { createRequire } from 'module';
import path from 'path';
import type { FullConfig, FullProject } from '@playwright/test';
import {
  ManifestWriter,
  getManifestFileName,
  type ManifestRenderer,
  type ManifestRunner,
  type ManifestTarget,
} from 'visual-regression-manifest';
import { toPosix } from './fs.utils';
import { readRemoteInfo } from './remote';

/**
 * The Playwright side of the run manifest: maps a worker's config onto
 * `ManifestWriter` from `visual-regression-manifest`, which owns
 * the format and the file. Nothing here knows the manifest shape itself.
 */

/**
 * `visual-regression-manifest.playwright.w<workerIndex>.json`: one file per
 * worker process, merged by the consumer like manifests of several machines.
 *
 * The label is `workerIndex`, not `parallelIndex`: Playwright restarts a
 * worker after a test failure, and the new process keeps the `parallelIndex`
 * but gets a fresh `workerIndex`. A file named after `parallelIndex` would be
 * overwritten by the restarted worker, dropping every entry the earlier
 * process recorded, the failed one included.
 */
export const manifestFileNameFor = (workerIndex: number) =>
  getManifestFileName(`playwright.w${workerIndex}`);

/** `reports/run.json` -> `reports/run.w3.json`: a configured path still gets one file per worker process. */
export const withWorkerLabel = (file: string, workerIndex: number) => {
  const ext = path.extname(file);
  return `${file.slice(0, file.length - ext.length)}.w${workerIndex}${ext}`;
};

/**
 * Resolves where a worker writes its manifest: the configured path relative
 * to `rootDir` (with the worker label inserted before the extension), the
 * project's `outputDir` by default, `null` when disabled.
 */
export const manifestPathFor = (
  option: string | false | undefined,
  {
    rootDir,
    outputDir,
    workerIndex,
  }: { rootDir: string; outputDir: string; workerIndex: number },
) => {
  if (option === false) return null;
  if (option)
    return withWorkerLabel(path.resolve(rootDir, option), workerIndex);
  return path.join(outputDir, manifestFileNameFor(workerIndex));
};

/** `tool.name` of the manifests this package writes. */
export const PACKAGE_NAME = '@pixsame/playwright-visual-regression-diff';

/* c8 ignore start */
const versionOf = (packageJson: string): string | undefined => {
  try {
    return (createRequire(__filename)(packageJson) as { version?: string })
      .version;
  } catch {
    return undefined;
  }
};
/* c8 ignore stop */

export const playwrightVersion = () =>
  versionOf('@playwright/test/package.json');

/** This package's own version, for the manifest's `tool` block. */
export const packageVersion = () => versionOf('../package.json');

/** `p` relative to `dir`, `/` separators (`.` for `dir` itself); `undefined` for no path. */
const relativeTo = (dir: string, p: string | undefined) =>
  p ? toPosix(path.relative(dir, p)) || '.' : undefined;

/**
 * Where the pixels came from: the remote Docker browser started by
 * `remoteBrowser()` when it is in use (`backend: 'docker'`, identified by the
 * Playwright version of the image and its digest), the local browser
 * otherwise (`backend: 'native'`).
 */
export const rendererFor = (
  browserName: string,
  browserVersion: string,
  env: NodeJS.ProcessEnv = process.env,
): ManifestRenderer => {
  const remote = readRemoteInfo(env);
  return remote
    ? {
        backend: 'docker',
        browser: browserName,
        browserVersion,
        rendererVersion: remote.playwrightVersion,
        ...(remote.imageDigest && { imageDigest: remote.imageDigest }),
      }
    : { backend: 'native', browser: browserName, browserVersion };
};

/** The resolved `matchImage` options an entry records; the same keys as the Cypress plugin's. */
export type ResolvedMatchImageOptions = {
  imagesPath: string;
  maxDiffThreshold: number;
  /** pixelmatch options. */
  diffConfig: object;
  createMissingImages: boolean;
  updateImages: boolean | 'failures-only';
  title?: string;
  matchAgainstPath?: string;
  /** Playwright's screenshot options; only JSON-serialisable keys are recorded. */
  screenshotConfig: object;
};

/**
 * What an entry records of the resolved options, under `extra.pixsame.options`;
 * the limit and pixelmatch's `diffConfig` are recorded by the comparison itself
 * (`comparison.maxDiffRatio` and `comparison.options`).
 */
export const toManifestOptions = (
  cfg: ResolvedMatchImageOptions,
): Record<string, unknown> => ({
  imagesPath: cfg.imagesPath,
  ...(cfg.title !== undefined && { title: cfg.title }),
  createMissingImages: cfg.createMissingImages,
  updateImages: cfg.updateImages,
  // Playwright screenshots come at the context's deviceScaleFactor (1 by default); nothing is rescaled
  forceDeviceScaleFactor: false,
  ...(cfg.matchAgainstPath !== undefined && {
    matchAgainstPath: cfg.matchAgainstPath,
  }),
  screenshotConfig: Object.fromEntries(
    Object.entries(cfg.screenshotConfig).filter(
      ([, value]) => typeof value !== 'function',
    ),
  ),
});

export type ManifestWorkerInput = {
  config: Pick<FullConfig, 'rootDir' | 'configFile' | 'workers' | 'shard'>;
  project: Pick<
    FullProject,
    'name' | 'testDir' | 'outputDir' | 'retries' | 'use'
  >;
  /** Slot of the worker, `0..workers - 1`; a restarted worker keeps it. */
  parallelIndex: number;
  /** Unique per worker process for the whole run; a restarted worker gets a new one. */
  workerIndex: number;
  browser: { name: string; version: string; headless: boolean };
  /** Global `matchImage` options as configured in `use`, verbatim. */
  options: Record<string, unknown>;
  env?: NodeJS.ProcessEnv;
};

/**
 * The `runner` block: Playwright's identity and the parts of the config that
 * reproduce the run. Paths are relative to `manifestDir`, the directory of the
 * manifest file.
 */
export const runnerFor = (
  { config, project, parallelIndex, workerIndex }: ManifestWorkerInput,
  manifestDir: string,
): ManifestRunner => ({
  name: 'playwright',
  version: playwrightVersion(),
  baseUrl: project.use.baseURL ?? null,
  configFile: relativeTo(manifestDir, config.configFile),
  extra: {
    playwright: {
      mode: 'run',
      retries: project.retries,
      project: project.name || undefined,
      testDir: relativeTo(manifestDir, project.testDir),
      outputDir: relativeTo(manifestDir, project.outputDir),
      workers: config.workers,
      shard: config.shard ?? undefined,
      parallelIndex,
      workerIndex,
    },
  },
});

/**
 * The operating system and CPU architecture the browser runs on: those of the
 * container for the remote Docker browser of `remoteBrowser()` (Linux, and no
 * architecture, when the container did not say), those of this machine
 * otherwise. The machine that runs the tests is the manifest's `host`.
 */
export const targetPlatformFor = (
  env: NodeJS.ProcessEnv = process.env,
): Pick<ManifestTarget, 'os' | 'arch'> => {
  const remote = readRemoteInfo(env);
  return remote
    ? {
        os: { name: remote.os ?? 'linux' },
        ...(remote.arch && { arch: remote.arch }),
      }
    : { os: { name: process.platform }, arch: process.arch };
};

/** What the worker's screenshots show: a page in the browser Playwright drives, on this machine or in the remote container. */
export const targetFor = ({
  project,
  browser,
  env,
}: Pick<
  ManifestWorkerInput,
  'project' | 'browser' | 'env'
>): ManifestTarget => ({
  kind: 'browser',
  ...targetPlatformFor(env),
  browser: {
    name: browser.name,
    version: browser.version,
    headless: browser.headless,
  },
  ...(project.use.viewport && { viewport: project.use.viewport }),
});

/**
 * A `ManifestWriter` for one worker. Playwright's `rootDir` is what relative
 * file inputs resolve against; the manifest's own paths are relative to the
 * directory of the manifest file.
 */
export const createManifestWriter = (
  manifestPath: string,
  input: ManifestWorkerInput,
) =>
  new ManifestWriter(manifestPath, {
    projectRoot: input.config.rootDir,
    tool: {
      name: PACKAGE_NAME,
      version: packageVersion(),
      config: input.options,
    },
    runner: runnerFor(input, path.dirname(path.resolve(manifestPath))),
    target: targetFor(input),
    ...(input.env && { env: input.env }),
  });
