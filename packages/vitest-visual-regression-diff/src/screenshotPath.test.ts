import { describe, expect, it } from 'vitest';
import path from 'node:path';
import {
  expandPathVariables,
  resolveImagesDir,
  screenshotName,
} from './screenshotPath.js';

const vars = { os: 'linux', browser: 'chromium', project: 'mobile' };
const dirFor = (imagesPath: string, specPath = 'src/nested/card.test.ts') =>
  resolveImagesDir({
    imagesPath,
    specPath,
    rootDir: '/root',
    pathVariables: vars,
  })
    .split(path.sep)
    .join('/');

describe('resolveImagesDir', () => {
  it('resolves relative paths against rootDir and expands {spec_path}', () => {
    expect(dirFor('{spec_path}/__image_snapshots__')).toBe(
      '/root/src/nested/__image_snapshots__',
    );
    expect(dirFor('shots')).toBe('/root/shots');
  });

  it('expands the platform tokens as whole segments and inside segments', () => {
    expect(dirFor('{spec_path}/__image_snapshots__/{platform}')).toBe(
      '/root/src/nested/__image_snapshots__/linux-chromium',
    );
    expect(dirFor('shots-{os}/{browser}')).toBe('/root/shots-linux/chromium');
    // {spec_path} expands to several segments, so it has to be one on its own
    expect(dirFor('{spec_path}-{browser}')).toBe('/root/{spec_path}-chromium');
    expect(dirFor('{nope}/{os}')).toBe('/root/{nope}/linux');
  });

  it('keeps absolute paths absolute', () => {
    expect(dirFor('/abs/{platform}')).toBe('/abs/linux-chromium');
  });

  it('sanitises token values', () => {
    expect(
      expandPathVariables('{platform}', {
        ...vars,
        os: 'win32',
        browser: 'my/br:ow*ser',
      }),
    ).toBe('win32-mybrowser');
    expect(expandPathVariables('{browser}', { ...vars, browser: '' })).toBe(
      'unknown',
    );
    expect(
      expandPathVariables('{browser}-{project}', {
        ...vars,
        project: 'ui (mobile)/x',
      }),
    ).toBe('chromium-ui (mobile)x');
  });
});

describe('screenshotName', () => {
  it('adds the counter and sanitises the title', () => {
    expect(screenshotName('home renders', 0)).toBe('home renders_#0');
    expect(screenshotName('home renders', 2)).toBe('home renders_#2');
    expect(screenshotName('a/b:c', 0)).toBe('abc_#0');
    // a title made only of characters a file name cannot have
    expect(screenshotName('///', 1)).toBe('screenshot_#1');
  });

  it('shortens a title the file system would refuse', () => {
    const title = `card: ${'very long '.repeat(40)}`;
    const name = screenshotName(title, 0);
    expect(Buffer.byteLength(`${name}.actual.png`)).toBe(255);
    expect(name).toMatch(/^card very long .*~[0-9a-f]{8}_#0$/);
  });
});
