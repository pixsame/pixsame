import fs from 'fs';
import path from 'path';
import { fitFileName } from '@pixsame/analysis';
import {
  FILE_SUFFIX,
  IMAGE_SNAPSHOT_PREFIX,
  PATH_VARIABLES,
  WINDOWS_LIKE_DRIVE_REGEX,
  type PathVariables,
} from './constants';
import sanitize from 'sanitize-filename';
import { parseAbsolutePath } from './afterScreenshot.hook';

// highest `_#n` index handed out per screenshot path during the current spec
const nameCacheCounter: Record<string, number> = {};
// counters as they were before the current test attempt started, for every
// path the attempt touched - a retry restores them so the regenerated
// screenshots get the same names again
const countersBeforeAttempt: Record<string, number> = {};
let currentAttempt: { testId: string; retry: number } | undefined;
// Names of long titles handed out during the current spec (`<path>_#n`), with
// the counter each one came from. The file name of such a title does not show
// the key of its counter, so cleanup looks it up here.
const namesApartFromTitle = new Map<
  string,
  { counterKey: string; n: number }
>();
const LONGEST_ENDING = `${FILE_SUFFIX.actual}.png`;
// what NTFS and APFS take for one file name
const MAX_FILE_NAME_UNITS = 255;

const resetMap = (map: Record<string, unknown>) => {
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
  for (const key in map) delete map[key];
};

// a token value becomes a directory name (or part of one), so it must be safe
// as a file name; only custom browser names can be anything unusual. The
// values cross the `cy.task` JSON bridge, so a missing one must not throw here
const toPathToken = (value: string | undefined) =>
  sanitize(String(value ?? '')) || 'unknown';

// every occurrence, without needing the es2021 lib for `replaceAll`
const replaceToken = (text: string, token: string, value: string) =>
  text.split(token).join(value);

/**
 * Expands `{platform}`, `{os}` and `{browser}` anywhere inside a path
 * segment (`shots-{platform}` works too). Unknown `{...}` stay literal.
 */
export const expandPathVariables = (
  pathPart: string,
  { os, browser }: PathVariables,
) => {
  const osToken = toPathToken(os);
  const browserToken = toPathToken(browser);
  return [
    [PATH_VARIABLES.platform, `${osToken}-${browserToken}`],
    [PATH_VARIABLES.os, osToken],
    [PATH_VARIABLES.browser, browserToken],
  ].reduce(
    (result, [token, value]) => replaceToken(result, token, value),
    pathPart,
  );
};

const parsePathPartVariables = (
  specPath: string,
  pathVariables: PathVariables,
  pathPart: string,
  i: number,
) => {
  // `{spec_path}` expands to several segments, so it has to be a whole one
  if (pathPart === PATH_VARIABLES.specPath) {
    return path.dirname(specPath);
  } else if (i === 0 && !pathPart) {
    // when unix-like absolute path
    return PATH_VARIABLES.unixSystemRootPath;
  } else if (i === 0 && WINDOWS_LIKE_DRIVE_REGEX.test(pathPart)) {
    // when win-like absolute path
    return path.join(PATH_VARIABLES.winSystemRootPath, pathPart[0]);
  }

  return expandPathVariables(pathPart, pathVariables);
};

const startAttempt = (testId: string, retry: number) => {
  const isSameTest = currentAttempt?.testId === testId;
  if (isSameTest && currentAttempt && retry > currentAttempt.retry) {
    for (const screenshotPath in countersBeforeAttempt) {
      nameCacheCounter[screenshotPath] = countersBeforeAttempt[screenshotPath];
    }
  }
  if (!isSameTest || (currentAttempt && retry !== currentAttempt.retry)) {
    resetMap(countersBeforeAttempt);
  }
  currentAttempt = { testId, retry };
};

export const generateScreenshotPath = ({
  titleFromOptions,
  imagesPath,
  specPath,
  pathVariables,
  currentRetryNumber,
  testId,
  projectRoot,
}: {
  titleFromOptions: string;
  imagesPath: string;
  specPath: string;
  /** What `{platform}`, `{os}` and `{browser}` in `imagesPath` expand to. */
  pathVariables: PathVariables;
  currentRetryNumber: number;
  /** Stable id of the test being run; used to tell a retry from the next test. */
  testId: string;
  /** Where relative paths start; needed to find a baseline saved under a long name. */
  projectRoot?: string;
}) => {
  const dir = path.join(
    ...imagesPath
      .split('/')
      .map(parsePathPartVariables.bind(void 0, specPath, pathVariables)),
  );
  const readable = sanitize(titleFromOptions);
  // The counter is kept per title. A title too long for a file name is told
  // apart by its hash, so another long title with the same start does not
  // share the counter. For every other title this is `<dir>/<title>`.
  const screenshotPath = path.join(
    dir,
    fitFileName(readable, '', titleFromOptions),
  );

  startAttempt(testId, currentRetryNumber);

  if (typeof nameCacheCounter[screenshotPath] === 'undefined') {
    nameCacheCounter[screenshotPath] = -1;
  }
  if (!(screenshotPath in countersBeforeAttempt)) {
    countersBeforeAttempt[screenshotPath] = nameCacheCounter[screenshotPath];
  }

  const n = ++nameCacheCounter[screenshotPath];
  const counter = `_#${n}`;
  const before = `${readable}${counter}`;
  // a name the file system could refuse is shortened, see `fitFileName`
  const short = fitFileName(readable, counter, titleFromOptions);
  if (short === before) {
    // the same string as ever, also for a title with nothing left after
    // `sanitize`, whose file is `<dir>_#n.png` next to the folder
    return path.join(
      IMAGE_SNAPSHOT_PREFIX,
      `${screenshotPath}${counter}${FILE_SUFFIX.actual}.png`,
    );
  }

  // Before names were shortened, a longer multi-byte name still worked where
  // the file system counts characters (255 UTF-16 units). A baseline saved
  // under such a name keeps it. A name whose `.actual.png` no file system
  // takes never worked, so it is not kept.
  const hasBaselineUnderOldName =
    projectRoot !== undefined &&
    `${before}${LONGEST_ENDING}`.length <= MAX_FILE_NAME_UNITS &&
    fs.existsSync(
      parseAbsolutePath({
        screenshotPath: path.join(dir, `${before}.png`),
        projectRoot,
      }),
    );
  const name = hasBaselineUnderOldName ? before : short;
  namesApartFromTitle.set(path.join(dir, name), {
    counterKey: screenshotPath,
    n,
  });

  return path.join(
    IMAGE_SNAPSHOT_PREFIX,
    dir,
    `${name}${FILE_SUFFIX.actual}.png`,
  );
};

const screenshotPathRegex = new RegExp(
  `^([\\s\\S]+?)_#([0-9]+)(?:(?:\\${FILE_SUFFIX.diff})|(?:\\${FILE_SUFFIX.actual}))?\\.(?:png|PNG)$`,
);
export const wasScreenshotUsed = (imagePath: string) => {
  const matched = imagePath.match(screenshotPathRegex);
  /* c8 ignore next */ if (!matched) return false;
  const [, screenshotPath, numString] = matched;
  const num = parseInt(numString);
  /* c8 ignore next */ if (!screenshotPath || isNaN(num)) return false;
  const known = namesApartFromTitle.get(`${screenshotPath}_#${num}`);
  if (known) return known.n <= nameCacheCounter[known.counterKey];
  return (
    screenshotPath in nameCacheCounter &&
    num <= nameCacheCounter[screenshotPath]
  );
};

export const resetScreenshotNameCache = () => {
  currentAttempt = undefined;
  resetMap(nameCacheCounter);
  resetMap(countersBeforeAttempt);
  namesApartFromTitle.clear();
};
