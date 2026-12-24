import type { ManifestEntry } from 'visual-regression-manifest';

export type RunnerName = 'cypress' | 'playwright' | 'vitest';

/** The fixture pages the harness serves; same markup for every runner. */
export type Fixture = 'blue' | 'red' | 'tall' | 'banner';

/** What a screenshot covers: the whole page, the viewport, or one element (`main`). */
export type Capture = 'fullPage' | 'viewport' | 'element';

/** The matchImage options every adapter understands. */
export type CommonOptions = {
  createMissingImages?: boolean;
  updateImages?: boolean | 'failures-only';
  maxDiffThreshold?: number;
};

/** What a run leaves behind, as the harness sees it. */
export type Observed = {
  exitCode: number;
  output: string;
  /** Manifest entries written by this run only. */
  entries: ManifestEntry[];
  /** Absolute paths of the baseline, `.actual` and `.diff` files, when present. */
  files: { baseline?: string; actual?: string; diff?: string };
  /** What the `{platform}` token expands to for this runner. */
  platformToken: string;
};

export type Workspace = {
  dir: string;
  baseUrl: string;
  /** Baseline path as it exists now, or undefined. */
  baseline: () => string | undefined;
};

export type Driver = {
  name: RunnerName;
  create: (baseUrl: string) => Promise<Workspace>;
  run: (
    ws: Workspace,
    run: {
      fixture: Fixture;
      options: CommonOptions;
      imagesPath?: string;
      capture: Capture;
    },
  ) => Promise<Observed>;
};

export type RunExpectation = {
  outcome: 'pass' | 'fail';
  /** Manifest `status` of the run's only entry. */
  status?: string;
  /** `extra.visualRegressionCompare.reason` of that entry. */
  reason?: string | string[];
  message?: RegExp;
  /** Whether the run told, in its output, that a baseline had no page layout. */
  oldBaselineNotice?: boolean;
  /** `extra.pixsame.analysis` of that entry: its label, and the sentence that must also end the failure message. */
  analysis?: { label: string; description: RegExp };
  files?: { baseline?: boolean; actual?: boolean; diff?: boolean };
  /** Whether the baseline carries the `FRSOURCE_CPVRD_V` marker afterwards. */
  baselineMarked?: boolean;
  /** Whether the baseline carries the page layout (`pixsame-layout-v<version>` chunk) afterwards. */
  baselineHasLayout?: boolean;
  /** Whether the baseline bytes are the same as before the run. */
  baselineUnchanged?: boolean;
  /** Expected directory segment of the baseline path, e.g. the `{platform}` value. */
  baselineInPlatformDir?: boolean;
};

export type Run = {
  fixture: Fixture;
  options?: CommonOptions;
  imagesPath?: string;
  /** Default: the whole page. */
  capture?: Capture;
  /** Mutate the workspace before the run, e.g. strip the marker. */
  before?: (ws: Workspace) => Promise<void> | void;
  expect: RunExpectation;
};

export type Scenario = {
  name: string;
  /** Pixsame-specific scenarios list the runners they apply to. Default: all. */
  runners?: RunnerName[];
  runs: Run[];
};
