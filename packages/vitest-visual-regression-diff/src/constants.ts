/** `tool.name` of the manifests this package writes. */
export const PACKAGE_NAME = '@pixsame/vitest-visual-regression-diff';

/** The browser command `matchImage` calls; registered by the `visualRegression()` plugin. */
export const COMMAND_NAME = 'pixsameMatchImage';

/**
 * The module the plugin serves to the browser: the global options and the
 * function that takes the layout snapshot.
 */
export const RUNTIME_MODULE_ID = 'virtual:pixsame/vitest-runtime';

export const FILE_SUFFIX = {
  diff: '.diff',
  actual: '.actual',
} as const;

export const PATH_VARIABLES = {
  specPath: '{spec_path}',
  /** `{os}-{browser}`, e.g. `linux-chromium` */
  platform: '{platform}',
  /** The system the tests run on, as `process.platform` names it: `linux`, `darwin` or `win32` */
  os: '{os}',
  /** The browser of the Vitest browser instance, e.g. `chromium`, `firefox` or `webkit` */
  browser: '{browser}',
  /** The name of the Vitest project; a browser instance without a name is named after its browser */
  project: '{project}',
  unixSystemRootPath: '{unix_system_root_path}',
  winSystemRootPath: '{win_system_root_path}',
} as const;

export const WINDOWS_LIKE_DRIVE_REGEX = /^[A-Z]:$/;

export const DEFAULT_IMAGES_PATH = '{spec_path}/__image_snapshots__';

/** Where the manifests go by default, relative to the project root. */
export const DEFAULT_MANIFEST_DIR = 'test-results';

/**
 * PNG metadata key and image format version, identical to the Cypress
 * plugin's and the Playwright package's: all three compare the same way, so a
 * baseline made by one is a valid baseline for the others.
 */
export const METADATA_KEY = 'FRSOURCE_CPVRD_V';
export const DIFF_IMAGES_VERSION = '1';
