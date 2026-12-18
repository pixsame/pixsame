import {
  analysisOf,
  analysisPlugin,
  captureComparison,
  drawPins,
  pinsOf,
  readLayout,
  withAnalysis,
  writeLayout,
  type Layout,
  type Pins,
} from '@pixsame/analysis';
import fs from 'fs';
import path from 'path';
import type pixelmatchType from 'pixelmatch' with {
  'resolution-mode': 'import',
};
import type {
  CompareContext,
  Comparer,
  Messages,
  Plugin,
} from 'visual-regression-compare' with { 'resolution-mode': 'import' };
import {
  ManifestWriter,
  type ManifestEntry,
  type ManifestEntryInput,
  type ManifestExtra,
  type ManifestTarget,
} from 'visual-regression-manifest';
import { FILE_SUFFIX } from './constants';
import { addPNGMetadata, isImageCurrentVersion } from './image.utils';

export type PixelmatchOptions = NonNullable<
  Parameters<typeof pixelmatchType>[5]
>;

// pixelmatch 7 and visual-regression-compare are ESM-only; a dynamic import
// keeps this package usable from a CommonJS `playwright.config` on every
// supported Node version
let pixelmatchPromise: Promise<typeof pixelmatchType> | undefined;
const loadPixelmatch = () =>
  (pixelmatchPromise ??= import('pixelmatch').then((m) => m.default));

export type CompareStatus =
  'passed' | 'failed' | 'missing-baseline' | 'created' | 'updated';

export type CompareInput = {
  /** Raw screenshot bytes as returned by Playwright. */
  imgNew: Buffer;
  /** Where the `.actual.png` is written (and kept when the comparison fails). */
  actualPath: string;
  /** The baseline to compare against and to create/update. */
  baselinePath: string;
  createMissingImages: boolean;
  updateImages: boolean | 'failures-only';
  maxDiffThreshold: number;
  diffConfig: PixelmatchOptions;
  /** Describe what changed when the comparison finds differences. Default `true`. */
  analysis?: boolean;
  /** What the page looked like when the screenshot was taken. Stored in the PNG, so it is there when this screenshot becomes a baseline. */
  layout?: Layout;
  /** Screenshot name recorded on the manifest entry; defaults to the baseline's file name. */
  name?: string;
  /** The test the screenshot belongs to, recorded on the manifest entry. */
  test?: { filePath: string; titlePath: string[]; retry: number };
  /** What the screenshot shows, where it differs from the run's `target`. */
  target?: ManifestTarget;
  /** Entry `extra` the comparer cannot know, e.g. the resolved `matchImage` options under `pixsame.options`. */
  extra?: ManifestExtra;
  /** Entry fields the comparer cannot know: the `renderer`. */
  entry?: Pick<ManifestEntryInput, 'renderer'>;
};

export type CompareResult = {
  status: CompareStatus;
  /** `true` when the test should fail. */
  error: boolean;
  message: string;
  /** What changed, in one sentence; only for a comparison that found differences. */
  description?: string;
  /** Share of differing pixels, 0..1; `0` when no comparison ran. */
  diffRatio: number;
  threshold: number;
  /** `true` whenever the baseline file was (re)written. */
  baselineWritten: boolean;
  /** The baseline exists but was saved before page layouts were recorded, and was not replaced now. */
  oldBaseline: boolean;
  /** Path of the `.diff.png` sibling of `actualPath`. */
  diffPath: string;
  /** The compared images (padded to a common size when they differed in size); absent when no comparison ran. */
  imgNew?: Buffer;
  imgOld?: Buffer;
  imgDiff?: Buffer;
  /**
   * The changes that have a place on the screenshot, numbered, and the rest
   * in words; only when the page's layout was known on both sides.
   */
  pins?: Pins;
  /** The screenshot with the pins drawn on it, for a failed comparison that has any. */
  imgChanges?: Buffer;
  /** What the comparer recorded in the manifest. */
  entry: ManifestEntry;
};

export const diffPathFor = (actualPath: string) =>
  actualPath.replace(FILE_SUFFIX.actual, FILE_SUFFIX.diff);

/** The words `matchImage` users need when there is nothing to compare with: the path and the way out. */
const messages: Partial<Messages> = {
  'missing-baseline': ({ baselinePath }) =>
    `Baseline image is missing at path: "${baselinePath}". Provide a baseline image or enable "createMissingImages" option in plugin configuration.`,
};

/** A baseline of a passed comparison that was not made by this package (no marker) is refreshed from the screenshot. */
const isUnstamped = ({ input }: CompareContext) =>
  input.files !== undefined &&
  !isImageCurrentVersion(fs.readFileSync(input.files.baseline));

/**
 * What `matchImage` does differently from the comparer's defaults:
 * - pixelmatch with every one of its options (`alpha`, `aaColor`, `diffColor`,
 *   `diffMask`, ...), not only the `threshold` and `includeAA` of the built-in
 *   engine, and anti-aliased pixels not counted unless asked for; registered
 *   under the built-in's name, so it takes its place; the compared images
 *   are handed to `@pixsame/analysis`, which says what changed;
 * - the `.diff.png` carries the package marker, like the screenshot does;
 * - a passed comparison whose baseline lacks the marker refreshes the baseline,
 *   so the file is rewritten once instead of by whoever runs the test next.
 */
const matchImagePlugin = (pixelmatch: typeof pixelmatchType): Plugin => ({
  name: '@pixsame/playwright-visual-regression-diff',
  setup: (api) => {
    api.on('beforeWrite', (ctx, { write }) => ({
      write: [
        ...write.map((file) =>
          file.ref.kind === 'diff'
            ? { ...file, bytes: addPNGMetadata(Buffer.from(file.bytes)) }
            : file,
        ),
        ...(ctx.decision?.status === 'passed' && isUnstamped(ctx)
          ? [
              {
                ref: { kind: 'baseline' as const, path: 'baseline' },
                bytes: ctx.input.actual,
              },
            ]
          : []),
      ],
    }));
    api.addEngine('pixelmatch', (options) => ({
      name: 'pixelmatch',
      colorMetric: 'yiq',
      colorThreshold:
        typeof options.threshold === 'number' ? options.threshold : 0.1,
      compare(baseline, actual) {
        const { width, height } = baseline;
        const diff = new Uint8ClampedArray(width * height * 4);
        const diffPixels = pixelmatch(
          baseline.data,
          actual.data,
          diff,
          width,
          height,
          { includeAA: false, ...options },
        );
        captureComparison(
          baseline,
          actual,
          { width, height, data: diff },
          options as PixelmatchOptions,
        );
        return {
          diffPixels,
          diffRatio: width * height === 0 ? 0 : diffPixels / (width * height),
          diff: { width, height, data: diff },
        };
      },
    }));
  },
});

/** A manifest writer that keeps its entries in memory: for a run with the manifest turned off. */
class MemoryManifestWriter extends ManifestWriter {
  override write() {}
  override flush() {}
}

/**
 * The comparer of one worker, recording into `writer` (or, with the manifest
 * disabled, into memory). Sizes that differ are padded and compared, as the
 * Cypress plugin does.
 */
export const createComparison = async (
  writer: ManifestWriter | null,
  { rootDir }: { rootDir: string },
): Promise<Comparer> => {
  const [{ createComparer, fsStore }, pixelmatch] = await Promise.all([
    import('visual-regression-compare'),
    loadPixelmatch(),
  ]);
  return createComparer({
    // every call names its files, so the store is never asked for a path
    store: fsStore({ baselineDir: rootDir }),
    onSizeMismatch: 'pad',
    manifest: {
      writer:
        writer ??
        new MemoryManifestWriter(path.join(rootDir, 'unused.json'), {
          projectRoot: rootDir,
          runner: { name: 'playwright' },
        }),
    },
    messages,
    plugins: [matchImagePlugin(pixelmatch), analysisPlugin()],
  });
};

/**
 * Stamps the screenshot with the package marker, compares it with the
 * baseline and leaves the files on disk the way the manifest contract
 * describes (`.actual.png` and `.diff.png` only for failures). The comparison
 * itself is `visual-regression-compare`'s; this maps `matchImage`'s options
 * onto it.
 */
export const compareImages = async (
  cfg: CompareInput,
  comparer: Comparer,
): Promise<CompareResult> => {
  const diffPath = diffPathFor(cfg.actualPath);
  const withLayout = cfg.analysis !== false && cfg.layout !== undefined;
  // stamped once, so every file derived from it carries the package marker
  // and, for analysis, the layout of the page
  const stamped = addPNGMetadata(cfg.imgNew);
  const actual = withLayout
    ? Buffer.from(writeLayout(stamped, cfg.layout as Layout))
    : stamped;
  const baselineBytes = withLayout
    ? await fs.promises.readFile(cfg.baselinePath).catch(() => undefined)
    : undefined;
  const baselineLayout = baselineBytes ? readLayout(baselineBytes) : undefined;
  // a baseline that exists but carries no layout of this version
  const oldBaseline = baselineBytes !== undefined && !baselineLayout;
  const compare = () =>
    comparer.compare(
      {
        name: cfg.name ?? path.basename(cfg.baselinePath, '.png'),
        actual,
        files: {
          baseline: cfg.baselinePath,
          actual: cfg.actualPath,
          diff: diffPath,
        },
        test: cfg.test,
        target: cfg.target,
        extra: cfg.extra,
        entry: cfg.entry,
        options: {
          limits: { maxDiffRatio: cfg.maxDiffThreshold },
          engineOptions: { ...cfg.diffConfig },
          update:
            cfg.updateImages === true
              ? 'all'
              : cfg.updateImages === 'failures-only'
                ? 'failures-only'
                : 'none',
          onMissingBaseline: cfg.createMissingImages ? 'create' : 'fail',
        },
      },
      { include: ['baseline', 'actual', 'diff'] },
    );
  const { entry, images } = await (cfg.analysis === false
    ? compare()
    : withAnalysis(compare, {
        layout:
          cfg.layout && baselineLayout
            ? { baseline: baselineLayout, actual: cfg.layout }
            : undefined,
        environment: {
          baseline: baselineLayout?.env,
          actual: cfg.layout?.env,
        },
      }));
  const status = entry.status as CompareStatus;
  const buffer = (bytes?: Uint8Array) =>
    bytes ? Buffer.from(bytes) : undefined;
  const analysis = analysisOf(entry);
  const pins = analysis?.facts ? pinsOf(analysis) : undefined;
  let imgChanges: Buffer | undefined;
  if (status === 'failed' && pins?.pins.length && images.actual) {
    const { decodePng, encodePng } = await import('visual-regression-compare');
    imgChanges = Buffer.from(
      encodePng(drawPins(decodePng(images.actual), pins.pins)),
    );
  }
  return {
    status,
    error: status === 'failed' || status === 'missing-baseline',
    message: entry.message ?? '',
    description: analysis?.description,
    ...(pins && { pins }),
    ...(imgChanges && { imgChanges }),
    diffRatio: entry.comparison.diffRatio,
    threshold: cfg.maxDiffThreshold,
    baselineWritten: entry.baselineWritten,
    // a replaced baseline got the layout just now
    oldBaseline: oldBaseline && entry.status !== 'updated',
    diffPath,
    imgNew: buffer(images.actual),
    imgOld: buffer(images.baseline),
    imgDiff: buffer(images.diff),
    entry,
  };
};
