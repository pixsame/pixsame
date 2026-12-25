import fs from 'fs';
import path from 'path';
import { fitFileName } from '@pixsame/analysis';
import sanitize from 'sanitize-filename';
import { PATH_VARIABLES, WINDOWS_LIKE_DRIVE_REGEX } from './constants';
import { targetPlatformFor } from './manifest.utils';

/** What `{platform}`, `{os}` and `{browser}` expand to. `browser` is the browser that rendered the screenshot, `os` the system that browser runs on. */
export type PathVariables = { os: string; browser: string };

/**
 * The path variables of a screenshot: where it was taken, which is the
 * manifest's `target`. With the remote Docker browser of `remoteBrowser()`
 * `os` is the container's system (`linux`), not the one of this machine.
 */
export const pathVariablesFor = (
  browser: string,
  env: NodeJS.ProcessEnv = process.env,
): PathVariables => ({
  os: targetPlatformFor(env).os?.name ?? process.platform,
  browser,
});

const toPathToken = (value: string) => sanitize(value) || 'unknown';

const replaceToken = (text: string, token: string, value: string) =>
  text.split(token).join(value);

/** Expands `{platform}`, `{os}` and `{browser}` anywhere in a segment; unknown `{...}` stay literal. */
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

export type ImagesDirInput = {
  /** The `imagesPath` option, always with `/` separators. */
  imagesPath: string;
  /** Test file path relative to `rootDir`, with `/` separators. */
  specPath: string;
  /** Playwright's `config.rootDir`; relative `imagesPath` values resolve against it. */
  rootDir: string;
  pathVariables: PathVariables;
};

/**
 * Resolves `imagesPath` to an absolute directory. `{spec_path}` has to be a
 * whole segment (it expands to several); the other tokens can sit anywhere.
 * Absolute unix (`/x`) and windows (`C:/x`) paths are kept absolute.
 */
export const resolveImagesDir = ({
  imagesPath,
  specPath,
  rootDir,
  pathVariables,
}: ImagesDirInput) => {
  const parts = imagesPath.split('/').map((part, i) => {
    if (part === PATH_VARIABLES.specPath) return path.dirname(specPath);
    if (i === 0 && !part) return path.sep; // unix-like absolute path
    if (i === 0 && WINDOWS_LIKE_DRIVE_REGEX.test(part))
      return `${part}${path.sep}`;
    return expandPathVariables(part, pathVariables);
  });
  const joined = path.join(...parts);
  return path.isAbsolute(joined) ? joined : path.resolve(rootDir, joined);
};

/**
 * Hands out `<title>_#n` names, counting repeated titles within one test
 * attempt like the Cypress plugin does within one spec.
 */
export class ScreenshotNamer {
  private readonly counters = new Map<string, number>();

  next(dir: string, title: string) {
    // the same text as before for a name that fits; two long titles that only
    // differ past the cut count apart
    const stem = path.join(dir, fitFileName(sanitize(title), '', title));
    const n = (this.counters.get(stem) ?? -1) + 1;
    this.counters.set(stem, n);
    const before = `${sanitize(title)}_#${n}`;
    // a name the file system could refuse is shortened, see `fitFileName`
    const name = fitFileName(sanitize(title), `_#${n}`, title);
    // Before names were shortened, some of them still worked: up to 251 bytes
    // as long as the comparison passed, and more where the file system counts
    // characters. A baseline saved under such a name keeps it.
    return name !== before && fs.existsSync(path.join(dir, `${before}.png`))
      ? before
      : name;
  }
}
