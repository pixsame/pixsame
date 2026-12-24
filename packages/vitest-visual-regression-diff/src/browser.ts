import { TestRunner } from 'vitest';
import { commands, page, server, type Locator } from 'vitest/browser';
import { globalOptions, snapshotLayout } from 'virtual:pixsame/vitest-runtime';
import type {
  LayoutPayload,
  MatchImageOptions,
  MatchImagePayload,
  MatchImageResponse,
  MatchImageResult,
  ScreenshotConfig,
} from './types.js';

export type {
  CompareStatus,
  MatchImageOptions,
  MatchImageResult,
  ScreenshotConfig,
} from './types.js';

declare module 'vitest/browser' {
  interface BrowserCommands {
    pixsameMatchImage: (
      payload: MatchImagePayload,
    ) => Promise<MatchImageResponse>;
  }
}

/** What `matchImage` takes a screenshot of: a locator or an element of the page under test. */
export type MatchImageTarget = Locator | Element;

type CurrentTest = NonNullable<ReturnType<typeof TestRunner.getCurrentTest>>;

/** Titles of the suites around the test and of the test, outermost first; the file is not one of them. */
const titlePathOf = (test: CurrentTest): string[] => {
  const titles = [test.name];
  for (
    let suite = test.suite;
    suite && suite.type === 'suite' && suite !== (test.file as unknown);
    suite = suite.suite
  )
    titles.unshift(suite.name);
  return titles;
};

// how many screenshots of a title each test attempt has taken
const counters = new Map<string, number>();

const nextIndex = (test: CurrentTest, dir: string, title: string) => {
  const { retryCount = 0, repeatCount = 0 } = test.result ?? {};
  const key = JSON.stringify([test.id, retryCount, repeatCount, dir, title]);
  const index = counters.get(key) ?? 0;
  counters.set(key, index + 1);
  return index;
};

const isLocator = (target: MatchImageTarget): target is Locator =>
  typeof (target as Locator).element === 'function';

/** Keeps what survives `JSON.stringify` unchanged: the manifest records the screenshot options. */
const serialisable = (config: ScreenshotConfig): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(config).filter(
      ([, value]) =>
        value === null ||
        ['string', 'number', 'boolean'].includes(typeof value),
    ),
  );

/**
 * What the page looks like right after `element` was screenshotted, in the
 * coordinates of that screenshot. `undefined` when it cannot be mapped to the
 * image (a `clip`) or the page cannot be read; analysis then uses the pixels
 * alone. It never throws: a snapshot must not fail a test.
 */
const captureLayout = (
  element: Element,
  config: ScreenshotConfig,
): LayoutPayload | undefined => {
  try {
    if ('clip' in config && config.clip) return undefined;
    // the screenshot scrolled the element into view
    const box = element.getBoundingClientRect();
    if (!(box.width > 0)) return undefined;
    const { count, root } = snapshotLayout({
      origin: [box.x, box.y],
      area: [box.width, box.height],
    });
    return { size: { width: box.width, height: box.height }, count, root };
  } catch {
    return undefined;
  }
};

/**
 * Takes a screenshot of `target` (the `<body>` of the page under test by
 * default, as `page.screenshot()` of `vitest/browser` does) and compares it
 * with its baseline. Resolves with the result of a comparison that passed,
 * created or updated the baseline; rejects when the screenshot differs by more
 * than `maxDiffThreshold` or the baseline is missing and may not be created.
 *
 * Needs the `visualRegression()` plugin in the Vitest config.
 */
export const matchImage = async (
  target?: MatchImageTarget,
  options: MatchImageOptions = {},
): Promise<MatchImageResult> => {
  const test = TestRunner.getCurrentTest();
  if (!test)
    throw new Error('[pixsame] matchImage has to be called in a test.');
  const merged = { ...globalOptions, ...options };
  const screenshotConfig = merged.screenshotConfig ?? {};
  const titlePath = titlePathOf(test);
  const title = merged.title ?? titlePath.join(' ');

  const screenshot = await page.screenshot({
    // options of Playwright's screenshot; other providers do not have them
    ...((merged.deterministicRendering ?? true) &&
      server.provider === 'playwright' && {
        animations: 'disabled',
        caret: 'hide',
      }),
    ...screenshotConfig,
    ...(target && { element: target }),
    save: false,
  });
  const layout =
    merged.analysis === false
      ? undefined
      : captureLayout(
          !target
            ? document.body
            : isLocator(target)
              ? target.element()
              : target,
          screenshotConfig,
        );

  const { name, error, ...result } = await commands.pixsameMatchImage({
    screenshot,
    options: {
      ...options,
      screenshotConfig: serialisable(screenshotConfig),
    },
    title,
    index: nextIndex(test, options.imagesPath ?? '', title),
    titlePath,
    retry: test.result?.retryCount ?? 0,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    ...(layout && { layout }),
  });
  if (error) throw new Error(`[${name}] ${result.message}`);
  return result;
};
