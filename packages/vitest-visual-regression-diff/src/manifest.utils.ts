import { createRequire } from 'node:module';
import path from 'node:path';
import {
  ManifestWriter,
  getManifestFileName,
  type ManifestRenderer,
  type ManifestRunner,
  type ManifestTarget,
} from 'visual-regression-manifest';
import { DEFAULT_MANIFEST_DIR, PACKAGE_NAME } from './constants.js';
import { toPosix } from './fs.utils.js';

/**
 * The Vitest side of the run manifest: maps a project's config onto
 * `ManifestWriter` from `visual-regression-manifest`, which owns the format
 * and the file. Nothing here knows the manifest shape itself.
 */

/**
 * The part of the manifest file name that tells the projects of a run apart:
 * the project name with everything but letters, digits, `_` and `-` replaced.
 * Vitest names a browser instance after its browser unless told otherwise, so
 * this is usually `chromium`, `firefox` or `webkit`. A sharded run
 * (`--shard`) adds its shard.
 */
export const manifestLabelFor = (
  projectName: string,
  browserName: string,
  shard?: { index: number; count: number },
) => {
  const label = [projectName, browserName, 'default']
    .map((name) =>
      name.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, ''),
    )
    .find(Boolean) as string;
  // the shards of one run must not overwrite each other's file
  return shard ? `${label}.shard-${shard.index}-of-${shard.count}` : label;
};

/** `visual-regression-manifest.vitest.<label>.json`: one file per Vitest project. */
export const manifestFileNameFor = (label: string) =>
  getManifestFileName(`vitest.${label}`);

/** `reports/run.json` -> `reports/run.chromium.json`: a configured path still gets one file per project. */
export const withProjectLabel = (file: string, label: string) => {
  const ext = path.extname(file);
  return `${file.slice(0, file.length - ext.length)}.${label}${ext}`;
};

/**
 * Resolves where a project writes its manifest: the configured path relative
 * to `rootDir` (with the project label inserted before the extension),
 * `test-results` in `rootDir` by default, `null` when disabled.
 */
export const manifestPathFor = (
  option: string | false | undefined,
  { rootDir, label }: { rootDir: string; label: string },
) => {
  if (option === false) return null;
  if (option) return withProjectLabel(path.resolve(rootDir, option), label);
  return path.join(rootDir, DEFAULT_MANIFEST_DIR, manifestFileNameFor(label));
};

/** This package's own version, for the manifest's `tool` block. */
/* c8 ignore start */
export const packageVersion = (): string | undefined => {
  try {
    return (
      createRequire(import.meta.url)('../package.json') as { version?: string }
    ).version;
  } catch {
    return undefined;
  }
};
/* c8 ignore stop */

/** `p` relative to `dir`, `/` separators (`.` for `dir` itself); `undefined` for no path. */
const relativeTo = (dir: string, p: string | undefined) =>
  p ? toPosix(path.relative(dir, p)) || '.' : undefined;

/** Where the pixels came from: the browser the Vitest provider drives. */
export const rendererFor = (
  browserName: string,
  browserVersion: string | undefined,
): ManifestRenderer => ({
  backend: 'native',
  browser: browserName,
  ...(browserVersion && { browserVersion }),
});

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
  /** The screenshot options, as `serialisable` made them for the manifest. */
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
  // screenshots come at the device scale factor of the browser context; nothing is rescaled
  forceDeviceScaleFactor: false,
  ...(cfg.matchAgainstPath !== undefined && {
    matchAgainstPath: cfg.matchAgainstPath,
  }),
  screenshotConfig: cfg.screenshotConfig,
});

export type ManifestProjectInput = {
  /** The Vitest project's `root`. */
  rootDir: string;
  configFile?: string;
  vitestVersion?: string;
  /** The Vitest project's name; empty for an unnamed project. */
  projectName: string;
  /** Name of the browser provider: `playwright`, `webdriverio` or `preview`. */
  provider: string;
  browser: { name: string; version?: string; headless: boolean };
  /** The viewport the project configures for its tests. */
  viewport?: { width: number; height: number };
  mode: 'run' | 'watch';
  retries?: number;
  shard?: { index: number; count: number };
  /** Global `matchImage` options as passed to the plugin, verbatim. */
  options: Record<string, unknown>;
  env?: NodeJS.ProcessEnv;
};

/**
 * The `runner` block: Vitest's identity and the parts of the config that
 * reproduce the run. Paths are relative to `manifestDir`, the directory of the
 * manifest file.
 */
export const runnerFor = (
  input: ManifestProjectInput,
  manifestDir: string,
): ManifestRunner => ({
  name: 'vitest',
  version: input.vitestVersion,
  baseUrl: null,
  configFile: relativeTo(manifestDir, input.configFile),
  extra: {
    vitest: {
      mode: input.mode,
      project: input.projectName || undefined,
      root: relativeTo(manifestDir, input.rootDir),
      provider: input.provider,
      retries: input.retries,
      shard: input.shard,
    },
  },
});

/**
 * The operating system and CPU architecture recorded as the target: those of
 * the machine that runs Vitest. A provider that connects to a browser on
 * another machine does not say where that browser runs.
 */
export const targetPlatform = (): Pick<ManifestTarget, 'os' | 'arch'> => ({
  os: { name: process.platform },
  arch: process.arch,
});

/** What the project's screenshots show: a page in the browser the provider drives. */
export const targetFor = ({
  browser,
  viewport,
}: Pick<ManifestProjectInput, 'browser' | 'viewport'>): ManifestTarget => ({
  kind: 'browser',
  ...targetPlatform(),
  browser: {
    name: browser.name,
    ...(browser.version && { version: browser.version }),
    headless: browser.headless,
  },
  ...(viewport && { viewport }),
});

/**
 * A `ManifestWriter` for one project. The project's `root` is what relative
 * file inputs resolve against; the manifest's own paths are relative to the
 * directory of the manifest file.
 */
export const createManifestWriter = (
  manifestPath: string,
  input: ManifestProjectInput,
) =>
  new ManifestWriter(manifestPath, {
    projectRoot: input.rootDir,
    tool: {
      name: PACKAGE_NAME,
      version: packageVersion(),
      config: input.options,
    },
    runner: runnerFor(input, path.dirname(path.resolve(manifestPath))),
    target: targetFor(input),
    ...(input.env && { env: input.env }),
  });
