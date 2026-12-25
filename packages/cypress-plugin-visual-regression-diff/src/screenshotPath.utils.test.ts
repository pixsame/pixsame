import { it, expect, describe, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { MAX_NAME_BYTES } from '@pixsame/analysis';
import {
  expandPathVariables,
  generateScreenshotPath,
  resetScreenshotNameCache,
  wasScreenshotUsed,
} from './screenshotPath.utils';
import { IMAGE_SNAPSHOT_PREFIX } from './constants';

const pathVariables = { os: 'linux', browser: 'chrome' };

const shot = (
  title: string,
  { retry = 0, testId = 'r1' }: { retry?: number; testId?: string } = {},
) =>
  generateScreenshotPath({
    titleFromOptions: title,
    imagesPath: 'images',
    specPath: 'some/spec.ts',
    pathVariables,
    currentRetryNumber: retry,
    testId,
  }).replace(/^.*\/images\//, '');

// the directory part of a generated path, with `/` separators
const dirFor = (
  imagesPath: string,
  variables = pathVariables,
  specPath = 'some/nested/spec.ts',
) =>
  path
    .dirname(
      generateScreenshotPath({
        titleFromOptions: 'title',
        imagesPath,
        specPath,
        pathVariables: variables,
        currentRetryNumber: 0,
        testId: 'r1',
      }),
    )
    .split(path.sep)
    .join('/')
    .replace(`${IMAGE_SNAPSHOT_PREFIX}/`, '');

beforeEach(resetScreenshotNameCache);

describe('path variables', () => {
  it('expands {platform}, {os} and {browser} as whole segments', () => {
    expect(dirFor('shots/{platform}')).toBe('shots/linux-chrome');
    expect(dirFor('shots/{os}/{browser}')).toBe('shots/linux/chrome');
  });

  it('splits by OS or by browser alone', () => {
    expect(dirFor('shots/{os}')).toBe('shots/linux');
    expect(dirFor('shots/{browser}')).toBe('shots/chrome');
    expect(
      dirFor('shots/{browser}', { os: 'darwin', browser: 'electron' }),
    ).toBe('shots/electron');
  });

  it('keeps the default layout untouched when no token is used', () => {
    expect(dirFor('{spec_path}/__image_snapshots__')).toBe(
      'some/nested/__image_snapshots__',
    );
  });

  it('expands tokens embedded in a segment, repeatedly', () => {
    expect(dirFor('shots-{platform}')).toBe('shots-linux-chrome');
    expect(dirFor('{browser}-{browser}/{os}_x')).toBe('chrome-chrome/linux_x');
  });

  it('combines with {spec_path}, which still has to be a whole segment', () => {
    expect(dirFor('{spec_path}/__image_snapshots__/{platform}')).toBe(
      'some/nested/__image_snapshots__/linux-chrome',
    );
    expect(dirFor('{spec_path}-{platform}')).toBe('{spec_path}-linux-chrome');
  });

  it('works at the end of absolute paths', () => {
    expect(dirFor('/abs/{platform}')).toBe(
      '{unix_system_root_path}/abs/linux-chrome',
    );
    expect(dirFor('C:/abs/{os}')).toBe('{win_system_root_path}/C/abs/linux');
  });

  it('leaves unknown tokens alone', () => {
    expect(dirFor('{nope}/{platform}')).toBe('{nope}/linux-chrome');
  });

  it('sanitizes the values so they are valid directory names', () => {
    expect(
      expandPathVariables('{platform}', {
        os: 'win32',
        browser: 'my/br:ow*ser',
      }),
    ).toBe('win32-mybrowser');
    expect(expandPathVariables('{browser}', { os: 'linux', browser: '' })).toBe(
      'unknown',
    );
    expect(expandPathVariables('{os}', { os: '..', browser: 'x' })).toBe(
      'unknown',
    );
  });

  it('does not throw when a value is missing (dropped by the task bridge)', () => {
    expect(
      expandPathVariables('{platform}', {
        os: 'linux',
        browser: undefined as unknown as string,
      }),
    ).toBe('linux-unknown');
  });

  it('numbers and retries screenshots per expanded path', () => {
    const tokenised = (retry = 0) =>
      generateScreenshotPath({
        titleFromOptions: 'title',
        imagesPath: 'shots/{platform}',
        specPath: 'some/spec.ts',
        pathVariables,
        currentRetryNumber: retry,
        testId: 'r1',
      })
        .split(path.sep)
        .join('/')
        .replace(`${IMAGE_SNAPSHOT_PREFIX}/`, '');
    expect([tokenised(), tokenised()]).toEqual([
      'shots/linux-chrome/title_#0.actual.png',
      'shots/linux-chrome/title_#1.actual.png',
    ]);
    // a retry of the same test reuses the names of the failed attempt
    expect(tokenised(1)).toBe('shots/linux-chrome/title_#0.actual.png');
  });

  it("does not count another platform's screenshot as used", () => {
    dirFor('shots/{platform}');
    expect(wasScreenshotUsed('shots/linux-chrome/title_#0.png')).toBe(true);
    expect(wasScreenshotUsed('shots/darwin-chrome/title_#0.png')).toBe(false);
  });
});

describe('generateScreenshotPath', () => {
  it('numbers repeated screenshots of the same title', () => {
    expect([shot('a'), shot('a'), shot('b')]).toEqual([
      'a_#0.actual.png',
      'a_#1.actual.png',
      'b_#0.actual.png',
    ]);
  });

  it('keeps numbering across tests that share a title', () => {
    shot('a', { testId: 'r1' });
    expect(shot('a', { testId: 'r2' })).toBe('a_#1.actual.png');
  });

  it('reuses the names of the failed attempt on retry', () => {
    shot('a');
    shot('a');
    expect(shot('a', { retry: 1 })).toBe('a_#0.actual.png');
    expect(shot('a', { retry: 1 })).toBe('a_#1.actual.png');
    expect(shot('a', { retry: 2 })).toBe('a_#0.actual.png');
  });

  it('restores every title the failed attempt used, not only the last one', () => {
    shot('a');
    shot('b');
    shot('b');
    expect(shot('a', { retry: 1 })).toBe('a_#0.actual.png');
    expect(shot('b', { retry: 1 })).toBe('b_#0.actual.png');
    expect(shot('b', { retry: 1 })).toBe('b_#1.actual.png');
  });

  it('does not rewind counters that belong to earlier tests', () => {
    shot('a', { testId: 'r1' });
    shot('a', { testId: 'r2' });
    expect(shot('a', { testId: 'r2', retry: 1 })).toBe('a_#1.actual.png');
    expect(wasScreenshotUsed('images/a_#0.png')).toBe(true);
  });

  it('starts a fresh attempt for the next test after a retried one', () => {
    shot('a', { testId: 'r1' });
    shot('a', { testId: 'r1', retry: 1 });
    // the next test is at retry 0 again and must not touch r1's counters
    expect(shot('a', { testId: 'r2' })).toBe('a_#1.actual.png');
    expect(shot('a', { testId: 'r2', retry: 1 })).toBe('a_#1.actual.png');
  });

  it('forgets screenshots of the failed attempt for cleanup purposes', () => {
    shot('a');
    shot('a');
    expect(wasScreenshotUsed('images/a_#1.png')).toBe(true);
    shot('a', { retry: 1 });
    expect(wasScreenshotUsed('images/a_#0.actual.png')).toBe(true);
    expect(wasScreenshotUsed('images/a_#1.png')).toBe(false);
  });
});

describe('resetScreenshotNameCache', () => {
  it('starts numbering from scratch', () => {
    shot('a');
    resetScreenshotNameCache();
    expect(shot('a', { retry: 1 })).toBe('a_#0.actual.png');
    expect(wasScreenshotUsed('images/a_#0.png')).toBe(true);
    expect(wasScreenshotUsed('images/nope_#0.png')).toBe(false);
  });
});

describe('long titles', () => {
  const stem = (file: string) => file.replace(/\.actual\.png$/, '');
  const bytes = (text: string) => Buffer.byteLength(text);

  it('keeps a name of exactly the limit', () => {
    const title = 'a'.repeat(MAX_NAME_BYTES - 3);
    expect(shot(title)).toBe(`${title}_#0.actual.png`);
  });

  it('shortens a longer name to the limit, with a hash of the title', () => {
    const title = 'a'.repeat(MAX_NAME_BYTES - 2);
    const file = shot(title);
    expect(stem(file)).toMatch(/^a+~[0-9a-f]{8}_#0$/);
    expect(bytes(stem(file))).toBe(MAX_NAME_BYTES);
    expect(bytes(file)).toBe(255);
  });

  it('counts bytes, not characters, and never cuts a character in half', () => {
    const title = '截图'.repeat(60); // 120 characters, 360 bytes
    const file = shot(title);
    expect(bytes(stem(file))).toBeLessThanOrEqual(MAX_NAME_BYTES);
    expect(stem(file)).toMatch(/^(截图)*截?~[0-9a-f]{8}_#0$/);
    // an emoji is 4 bytes and two UTF-16 units
    expect(stem(shot('😀'.repeat(80)))).toMatch(/^(😀)+~[0-9a-f]{8}_#0$/);
  });

  it('gives the same title the same name, and numbers repeats', () => {
    const title = 'b'.repeat(300);
    const first = shot(title);
    expect(shot(title)).toBe(first.replace('_#0', '_#1'));
    resetScreenshotNameCache();
    expect(shot(title)).toBe(first);
  });

  it('gives two long titles with the same start different names', () => {
    const start = 'c'.repeat(300);
    expect(shot(`${start} one`)).not.toBe(shot(`${start} two`));
  });

  it('reuses the names of the failed attempt on retry', () => {
    const title = 'd'.repeat(300);
    const first = shot(title);
    shot(title);
    expect(shot(title, { retry: 1 })).toBe(first);
  });

  it('knows which shortened names were used, for cleanup', () => {
    const title = 'e'.repeat(300);
    const first = `images/${stem(shot(title))}`;
    const second = `images/${stem(shot(title))}`;
    expect(wasScreenshotUsed(`${first}.png`)).toBe(true);
    expect(wasScreenshotUsed(`${second}.actual.png`)).toBe(true);
    expect(wasScreenshotUsed(first.replace('_#0', '_#2') + '.png')).toBe(false);
    // the retry took one screenshot only
    shot(title, { retry: 1 });
    expect(wasScreenshotUsed(`${first}.png`)).toBe(true);
    expect(wasScreenshotUsed(`${second}.png`)).toBe(false);
  });

  it('counts each long title on its own, also when they start the same', () => {
    const start = 'f'.repeat(300);
    expect(shot(`${start} one`)).toMatch(/_#0\.actual\.png$/);
    expect(shot(`${start} two`)).toMatch(/_#0\.actual\.png$/);
    expect(shot(`${start} one`)).toMatch(/_#1\.actual\.png$/);
  });

  describe('with a baseline saved before names were shortened', () => {
    let projectRoot: string;
    beforeEach(() => {
      projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pixsame-names-'));
      fs.mkdirSync(path.join(projectRoot, 'images'));
    });
    afterEach(() => {
      fs.rmSync(projectRoot, { recursive: true, force: true });
    });
    const call = (title: string, imagesPath = 'images') =>
      path.basename(
        generateScreenshotPath({
          titleFromOptions: title,
          imagesPath,
          specPath: 'some/spec.ts',
          pathVariables,
          currentRetryNumber: 0,
          testId: 'r1',
          projectRoot,
        }),
      );

    it('keeps the old name, and shortens the next screenshot', () => {
      // `<title>_#0.actual.png` is 96 characters and 260 bytes: only a file
      // system that counts characters could write it. The baseline itself is
      // 253 bytes, so this test can create it anywhere.
      const title = '图'.repeat(82);
      fs.writeFileSync(path.join(projectRoot, 'images', `${title}_#0.png`), '');
      expect(call(title)).toBe(`${title}_#0.actual.png`);
      expect(wasScreenshotUsed(`images/${title}_#0.png`)).toBe(true);
      // no baseline under the old name for the second screenshot
      expect(call(title)).toMatch(/^图+~[0-9a-f]{8}_#1\.actual\.png$/);
      expect(wasScreenshotUsed(`images/${title}_#1.png`)).toBe(false);
    });

    it('finds it under an absolute imagesPath too', () => {
      const title = '图'.repeat(82);
      const dir = path.join(projectRoot, 'elsewhere');
      fs.mkdirSync(dir);
      fs.writeFileSync(path.join(dir, `${title}_#0.png`), '');
      expect(call(title, dir.split(path.sep).join('/'))).toBe(
        `${title}_#0.actual.png`,
      );
    });

    it('does not keep a name whose .actual.png no file system takes', () => {
      const title = 'a'.repeat(246);
      fs.writeFileSync(path.join(projectRoot, 'images', `${title}_#0.png`), '');
      expect(call(title)).toMatch(/^a+~[0-9a-f]{8}_#0\.actual\.png$/);
    });
  });
});

describe('a title with nothing left after sanitizing', () => {
  it('keeps its file next to the folder, as before', () => {
    const file = generateScreenshotPath({
      titleFromOptions: '???',
      imagesPath: 'images',
      specPath: 'some/spec.ts',
      pathVariables,
      currentRetryNumber: 0,
      testId: 'r1',
    });
    expect(file).toBe(path.join(IMAGE_SNAPSHOT_PREFIX, 'images_#0.actual.png'));
    expect(wasScreenshotUsed('images_#0.png')).toBe(true);
  });
});
