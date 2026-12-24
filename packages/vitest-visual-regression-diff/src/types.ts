import type pixelmatch from 'pixelmatch';
import type { ScreenshotOptions } from 'vitest/browser';
import type { LayoutNode } from '@pixsame/analysis';

// Types only: this file is imported by the browser entry and by the plugin.

export type PixelmatchOptions = NonNullable<Parameters<typeof pixelmatch>[5]>;

export type CompareStatus =
  'passed' | 'failed' | 'missing-baseline' | 'created' | 'updated';

/** What `page.screenshot()` of `vitest/browser` takes, without the keys `matchImage` sets itself. */
export type ScreenshotConfig = Omit<
  ScreenshotOptions,
  'element' | 'base64' | 'save' | 'path'
>;

export type MatchImageOptions = {
  /**
   * Where baselines live. Relative paths resolve against the project `root`.
   * Tokens: `{spec_path}` (directory of the test file, whole segment only),
   * `{platform}` (`{os}-{browser}`), `{os}`, `{browser}`.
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
  /** Passed to `page.screenshot()` of `vitest/browser`. */
  screenshotConfig?: ScreenshotConfig;
  /**
   * Disables CSS animations and hides the caret for the screenshot. Only the
   * Playwright provider has these screenshot options. @default true
   */
  deterministicRendering?: boolean;
  /**
   * Describe what changed when a comparison finds differences (changed areas,
   * a layout shift, rendering noise). It never changes whether the comparison
   * passes. @default true
   */
  analysis?: boolean;
};

export type VisualRegressionOptions = MatchImageOptions & {
  /**
   * Where the run manifest goes (relative paths resolve against the project
   * `root`); `false` disables it. Every Vitest project (browser instance)
   * writes its own file, so a configured `reports/run.json` becomes
   * `reports/run.chromium.json`, `reports/run.firefox.json`, ...
   * @default 'test-results/visual-regression-manifest.vitest.<project>.json'
   */
  manifestPath?: string | false;
};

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
};

/** The layout snapshot as the browser sends it; the plugin adds the scale and the environment. */
export type LayoutPayload = {
  size: { width: number; height: number };
  count: number;
  root: LayoutNode;
};

/** What the browser side of `matchImage` sends to the plugin. */
export type MatchImagePayload = {
  /** The screenshot, a base64 PNG. */
  screenshot: string;
  /** The options of this call; the plugin lays them over the global ones. */
  options: Omit<MatchImageOptions, 'screenshotConfig'> & {
    /** Only the JSON-serialisable keys, for the manifest. */
    screenshotConfig?: Record<string, unknown>;
  };
  /** The screenshot name without the counter. */
  title: string;
  /** How many screenshots of this title the test attempt took before this one. */
  index: number;
  /** Titles of the suites around the test and of the test, outermost first. */
  titlePath: string[];
  retry: number;
  /** Size of the page the test runs in, in CSS pixels. */
  viewport: { width: number; height: number };
  layout?: LayoutPayload;
};

/** What the plugin answers. `error` is `true` when the test should fail. */
export type MatchImageResponse = MatchImageResult & {
  /** The screenshot name with the counter, e.g. `card_#0`. */
  name: string;
  error: boolean;
};
