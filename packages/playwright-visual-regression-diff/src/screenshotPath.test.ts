import { describe, expect, it } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { REMOTE_INFO_ENV_KEY } from './constants';
import {
  expandPathVariables,
  pathVariablesFor,
  resolveImagesDir,
  ScreenshotNamer,
} from './screenshotPath';

const vars = { os: 'linux', browser: 'chromium' };
const dirFor = (imagesPath: string, specPath = 'tests/nested/home.spec.ts') =>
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
      '/root/tests/nested/__image_snapshots__',
    );
    expect(dirFor('shots')).toBe('/root/shots');
  });

  it('expands the platform tokens as whole segments and inside segments', () => {
    expect(dirFor('{spec_path}/__image_snapshots__/{platform}')).toBe(
      '/root/tests/nested/__image_snapshots__/linux-chromium',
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
        os: 'win32',
        browser: 'my/br:ow*ser',
      }),
    ).toBe('win32-mybrowser');
    expect(expandPathVariables('{browser}', { os: 'linux', browser: '' })).toBe(
      'unknown',
    );
  });
});

describe('ScreenshotNamer', () => {
  it('numbers repeated titles per directory and sanitises them', () => {
    const namer = new ScreenshotNamer();
    expect(namer.next('/a', 'home renders')).toBe('home renders_#0');
    expect(namer.next('/a', 'home renders')).toBe('home renders_#1');
    expect(namer.next('/b', 'home renders')).toBe('home renders_#0');
    expect(namer.next('/a', 'a/b:c')).toBe('abc_#0');
  });

  it('shortens a title the file system would refuse, and counts long titles apart', () => {
    const namer = new ScreenshotNamer();
    const start = 'very long '.repeat(40);
    const one = namer.next('/a', `${start}one`);
    const two = namer.next('/a', `${start}two`);
    expect(Buffer.byteLength(`${one}.actual.png`)).toBe(255);
    expect(one).toMatch(/^very long .*~[0-9a-f]{8}_#0$/);
    expect(two).toMatch(/~[0-9a-f]{8}_#0$/);
    expect(two).not.toBe(one);
    expect(namer.next('/a', `${start}one`)).toBe(one.replace(/_#0$/, '_#1'));
  });
});

describe('ScreenshotNamer and baselines saved before names were shortened', () => {
  it('keeps the old name of a baseline that exists, and shortens the others', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixsame-names-'));
    // 248 bytes: `<name>.png` fits in 255, `<name>.actual.png` does not
    const title = 'a'.repeat(245);
    fs.writeFileSync(path.join(dir, `${title}_#0.png`), '');
    const namer = new ScreenshotNamer();
    expect(namer.next(dir, title)).toBe(`${title}_#0`);
    // no baseline under the old name for the second screenshot
    expect(namer.next(dir, title)).toMatch(/^a+~[0-9a-f]{8}_#1$/);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

describe('pathVariablesFor', () => {
  const remoteEnv = (platform: { os?: string; arch?: string } = {}) => ({
    [REMOTE_INFO_ENV_KEY]: JSON.stringify({
      containerId: 'abc',
      image: 'mcr.microsoft.com/playwright:v1.63.0-noble',
      playwrightVersion: '1.63.0',
      wsEndpoint: 'ws://127.0.0.1:3000/',
      reused: false,
      ...platform,
    }),
  });

  it('names this machine for a local browser', () => {
    expect(pathVariablesFor('chromium', {})).toEqual({
      os: process.platform,
      browser: 'chromium',
    });
  });

  it('names the container of a remote browser, not this machine', () => {
    expect(
      pathVariablesFor('webkit', remoteEnv({ os: 'not-this-os', arch: 'x64' })),
    ).toEqual({ os: 'not-this-os', browser: 'webkit' });
    // a container that did not say is Linux
    expect(pathVariablesFor('chromium', remoteEnv())).toEqual({
      os: 'linux',
      browser: 'chromium',
    });
  });

  it('puts the baselines of a remote browser into the folder of its system', () => {
    const dir = resolveImagesDir({
      imagesPath: '{spec_path}/__image_snapshots__/{os}/remote-{platform}',
      specPath: 'tests/home.spec.ts',
      rootDir: '/root',
      pathVariables: pathVariablesFor(
        'chromium',
        remoteEnv({ os: 'not-this-os' }),
      ),
    });
    expect(dir.split(path.sep).join('/')).toMatch(
      /\/tests\/__image_snapshots__\/not-this-os\/remote-not-this-os-chromium$/,
    );
  });
});
