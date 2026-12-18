import { createRequire } from 'module';
import os from 'os';
import path from 'path';
import {
  ManifestWriter,
  getManifestFileName,
  toPosix,
  type EnvLike,
  type ManifestHeader,
  type ManifestHost,
  type ManifestTarget,
} from 'visual-regression-manifest';
import fs from 'fs';
import { FILE_SUFFIX } from './constants';
import { getPluginConfig, supportsExpose } from './version.utils';
import type { ManifestBrowser, ManifestEntry, ManifestRunner } from './types';

export { toPosix };

/**
 * The plugin's side of the run manifest: maps the Cypress config and events
 * onto `ManifestWriter` from `visual-regression-manifest`, which
 * owns the format, and writes the file where the config says.
 */

/** The subset of the Cypress plugin config the manifest needs; everything is optional so unit tests can pass `{}`. */
export type ManifestConfig = Partial<
  Pick<
    Cypress.PluginConfigOptions,
    | 'projectRoot'
    | 'screenshotsFolder'
    | 'testingType'
    | 'version'
    | 'expose'
    | 'env'
    | 'platform'
    | 'arch'
    | 'configFile'
    | 'isTextTerminal'
    | 'isInteractive'
    | 'baseUrl'
    | 'specPattern'
    | 'viewportWidth'
    | 'viewportHeight'
    | 'retries'
  >
>;

/** What `before:run` hands over; typed loosely so unit tests can pass a subset. */
export type ManifestRunDetails = Partial<
  Pick<
    Cypress.BeforeRunDetails,
    | 'browser'
    | 'specs'
    | 'specPattern'
    | 'system'
    | 'runUrl'
    | 'group'
    | 'tag'
    | 'parallel'
    | 'cypressVersion'
  >
>;

export type ManifestBrowserInput = Pick<Cypress.Browser, 'name' | 'version'> &
  Partial<Pick<Cypress.Browser, 'family' | 'isHeadless'>>;

// one manifest per process: Cypress runs the plugin file once per run
let builder: ManifestWriter | null = null;

/** A manifest writer that keeps its entries in memory: for a run with the manifest turned off. */
class MemoryManifestWriter extends ManifestWriter {
  override write() {}
  override flush() {}
}

/** `tool.name` of the manifests this plugin writes. */
export const PLUGIN_NAME = '@pixsame/cypress-plugin-visual-regression-diff';
/**
 * This package's own version, for the manifest's `tool` block. Read from the
 * published `package.json` next to `dist`; `undefined` when it cannot be
 * resolved (e.g. from an ESM bundle without `__filename`). Lives here, on the
 * Node side, so the browser bundle (`support.js`) never imports `module`.
 */
const getPluginVersion = (): string | undefined => {
  try {
    return (
      createRequire(__filename)('../package.json') as { version?: string }
    ).version;
  } catch {
    /* c8 ignore next */
    return undefined;
  }
};
const version = getPluginVersion();

const OPTION_KEY = 'pluginVisualRegressionManifestPath';
const OPTION_PREFIX = 'pluginVisualRegression';

/**
 * Resolves where the manifest is written, or `null` when it is disabled
 * (`pluginVisualRegressionManifestPath: false`) or the config is incomplete.
 */
export const getManifestPath = (config: ManifestConfig): string | null => {
  if (!config.projectRoot) return null;
  const option = getPluginConfig(
    config as Cypress.PluginConfigOptions,
    OPTION_KEY,
  );
  if (option === false || option === 'false') return null;
  if (typeof option === 'string' && option) {
    return path.resolve(config.projectRoot, option);
  }
  const dir =
    config.screenshotsFolder ||
    path.join(config.projectRoot, 'cypress', 'screenshots');
  return path.join(dir, getManifestFileName(config.testingType));
};

/**
 * Global plugin options as configured, with the `pluginVisualRegression`
 * prefix stripped (`pluginVisualRegressionUpdateImages` -> `updateImages`).
 * Values are kept verbatim, so CLI-provided ones stay strings.
 */
export const getPluginOptions = (
  config: ManifestConfig,
): Record<string, unknown> => {
  const source =
    (supportsExpose(config.version ?? '') ? config.expose : config.env) ?? {};
  const options: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (key.startsWith(OPTION_PREFIX) && key.length > OPTION_PREFIX.length) {
      const rest = key.slice(OPTION_PREFIX.length);
      options[rest.charAt(0).toLowerCase() + rest.slice(1)] = value;
    }
  }
  return options;
};

const toManifestBrowser = (browser: ManifestBrowserInput): ManifestBrowser => ({
  name: browser.name,
  version: browser.version,
  ...(browser.family !== undefined && { family: browser.family }),
  ...(browser.isHeadless !== undefined && { headless: browser.isHeadless }),
});

/** `p` relative to `dir`, `/` separators; `undefined` for no path. */
const relativeTo = (dir: string, p: string | undefined) =>
  p ? toPosix(path.relative(dir, path.resolve(p))) : undefined;

/**
 * Seeds the run-level manifest data from the Cypress config, the process and
 * the environment. `details` (from `before:run`) adds what is only known in
 * run mode: the spec list, the OS version, Cypress Cloud fields.
 *
 * Every path of the manifest is relative to the directory of the manifest
 * file, so the config and spec paths are made relative to it here; the
 * entries' paths are rebased by the writer.
 */
export const initManifestRun = (
  config: ManifestConfig,
  details?: ManifestRunDetails,
  env: EnvLike = process.env,
): ManifestHeader => {
  const mode: 'run' | 'open' =
    config.isTextTerminal === true ||
    (config.isTextTerminal === undefined && config.isInteractive === false)
      ? 'run'
      : 'open';
  // Cypress always has one; a bare config (unit tests) gets the working directory
  const projectRoot = config.projectRoot ?? process.cwd();
  const manifestPath = getManifestPath(config);
  const manifestDir = manifestPath
    ? path.dirname(manifestPath)
    : path.resolve(projectRoot);
  const viewport =
    config.viewportWidth && config.viewportHeight
      ? { width: config.viewportWidth, height: config.viewportHeight }
      : undefined;
  const runner: ManifestRunner = {
    name: 'cypress',
    version: details?.cypressVersion ?? config.version,
    baseUrl: config.baseUrl,
    specs: details?.specs?.map((spec) =>
      toPosix(
        path.relative(manifestDir, path.resolve(projectRoot, spec.relative)),
      ),
    ),
    configFile: relativeTo(manifestDir, config.configFile),
    extra: {
      cypress: {
        testingType: config.testingType,
        mode,
        specPattern: details?.specPattern ?? config.specPattern,
        retries: config.retries,
        cloud: details?.runUrl
          ? {
              runUrl: details.runUrl,
              group: details.group,
              tag: details.tag,
              parallel: details.parallel,
            }
          : undefined,
      },
    },
  };
  // the browser runs on the machine Cypress runs on
  const host: ManifestHost = {
    os: {
      name: process.platform,
      release: os.release(),
      ...(details?.system?.osVersion && {
        version: details.system.osVersion,
      }),
    },
    arch: process.arch,
  };
  const target: ManifestTarget = {
    kind: 'browser',
    os: { name: config.platform ?? process.platform },
    arch: config.arch ?? process.arch,
    ...(details?.browser && { browser: toManifestBrowser(details.browser) }),
    ...(viewport && { viewport }),
  };
  const header = {
    projectRoot,
    host,
    env,
    tool: {
      name: PLUGIN_NAME,
      ...(version && { version }),
      config: getPluginOptions(config),
    },
    runner,
    target,
  };
  builder = manifestPath
    ? new ManifestWriter(manifestPath, header)
    : new MemoryManifestWriter(path.join(projectRoot, 'unused'), header);
  return builder.header;
};

/**
 * The run's manifest writer: every recording call writes the file, and the
 * comparer records into it. `before:run` does not fire in `cypress open`, so
 * it is seeded from the config then.
 */
export const getManifestWriter = (config: ManifestConfig) => {
  if (!builder) initManifestRun(config);
  return builder as ManifestWriter;
};

const clearBuilder = () => {
  builder = null;
};

/**
 * Records the browser Cypress launched (`before:browser:launch`, fires in
 * both `run` and `open` mode). The file is only rewritten when it exists
 * already, i.e. when something was recorded.
 */
export const setManifestBrowser = (
  config: ManifestConfig,
  browser: ManifestBrowserInput,
) => {
  if (!getManifestPath(config)) return;
  const current = getManifestWriter(config);
  current.header.target = {
    ...current.header.target,
    browser: toManifestBrowser(browser),
  };
  if (current.size > 0) current.write();
};

/** Marks a screenshot as approved (baseline replaced by the `.actual.png`) after a headed review. */
export const markManifestEntryApproved = (
  config: ManifestConfig,
  {
    img,
    imgOld,
    specPath,
  }: { img: string; imgOld?: string; specPath?: string },
): ManifestEntry | null => {
  const manifestPath = getManifestPath(config);
  if (!manifestPath) return null;
  return getManifestWriter(config).approve({
    actualPath: img,
    baselinePath: imgOld ?? img.replace(FILE_SUFFIX.actual, ''),
    testFile: specPath,
  });
};

/**
 * Drops the entries of one test file. Called when a spec starts, so that a
 * re-run in `cypress open` (which restarts the screenshot counters) does not
 * leave stale entries behind.
 */
export const dropSpecEntries = (config: ManifestConfig, specPath: string) => {
  if (!getManifestPath(config)) return;
  getManifestWriter(config).dropTestFile(specPath);
};

/**
 * Forgets every entry, removes a manifest left over from a previous run and
 * re-seeds the run-level data (with the `before:run` details when given).
 */
export const resetManifest = (
  config: ManifestConfig,
  details?: ManifestRunDetails,
  env?: EnvLike,
) => {
  // a config without a project root (unit tests) cannot seed a run; the next
  // recording call brings a complete config and seeds it lazily
  clearBuilder();
  if (config.projectRoot) initManifestRun(config, details, env);
  const manifestPath = getManifestPath(config);
  if (manifestPath && fs.existsSync(manifestPath)) fs.unlinkSync(manifestPath);
};

/** Current in-memory entries, sorted the way they are written. Intended for tests. */
export const getManifestEntries = (): ManifestEntry[] =>
  builder?.entries() ?? [];
