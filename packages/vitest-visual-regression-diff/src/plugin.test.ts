import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { dir, setGracefulCleanup } from 'tmp-promise';
import { readManifestFile, validateManifest } from 'visual-regression-manifest';
import type { Plugin } from 'vitest/config';
import type { BrowserCommandContext, TestProject } from 'vitest/node';
import { COMMAND_NAME, PACKAGE_NAME, RUNTIME_MODULE_ID } from './constants.js';
import {
  assertAccess,
  createSerializer,
  runtimeModuleSource,
  visualRegression,
} from './plugin.js';
import type {
  MatchImagePayload,
  MatchImageResponse,
  VisualRegressionOptions,
} from './types.js';

setGracefulCleanup();

const screenshot = fs
  .readFileSync(
    path.resolve(
      import.meta.dirname,
      '..',
      '__tests__',
      'fixtures',
      'screenshot.png',
    ),
  )
  .toString('base64');

/** What the command reads from Vitest: a project of a run in the given root. */
const fakeProject = (
  root: string,
  name: string,
  browser: string,
  shard?: { index: number; count: number },
) => {
  const vite = {
    config: {
      root,
      configFile: path.join(root, 'vitest.config.ts'),
      server: { fs: { strict: true, allow: [root], deny: [] } },
      fsDenyGlob: () => false,
      safeModulePaths: new Set<string>(),
    },
  };
  return {
    name,
    config: {
      root,
      retry: 2,
      api: { allowWrite: true },
      browser: {
        enabled: true,
        name: browser,
        headless: true,
        viewport: { width: 640, height: 400 },
      },
    },
    vite,
    vitest: {
      version: '5.1.2',
      vite,
      config: { watch: false, api: { allowWrite: true }, shard },
    },
  } as unknown as TestProject;
};

const setup = async (options: VisualRegressionOptions = {}) => {
  const { path: root } = await dir();
  const plugin = visualRegression(options);
  const config = (plugin.config as () => unknown)() as {
    test: {
      browser: {
        commands: Record<
          string,
          (
            context: BrowserCommandContext,
            payload: MatchImagePayload,
          ) => Promise<MatchImageResponse>
        >;
      };
    };
  };
  const closers: (() => Promise<void>)[] = [];
  const vitest = { onClose: (fn: () => Promise<void>) => closers.push(fn) };
  /** What Vitest does with the plugin for every project before a run. */
  const configure = (project: TestProject) =>
    (plugin.configureVitest as unknown as (context: unknown) => void)({
      vitest,
      project,
    });
  configure({ config: {} } as unknown as TestProject);
  const run = (
    project: TestProject,
    extra: Partial<MatchImagePayload> = {},
    provider: unknown = {
      name: 'playwright',
      browser: { version: () => '131.0.0.0' },
    },
    testPath: string | undefined = path.join(root, 'src', 'card.test.ts'),
  ) =>
    config.test.browser.commands[COMMAND_NAME](
      { project, provider, testPath } as unknown as BrowserCommandContext,
      {
        screenshot,
        options: {},
        title: 'card',
        index: 0,
        titlePath: ['card'],
        retry: 0,
        viewport: { width: 640, height: 400 },
        ...extra,
      },
    );
  return {
    root,
    run,
    configure,
    close: () => Promise.all(closers.map((close) => close())),
  };
};

describe('the matchImage command', () => {
  it('writes one manifest per project, into test-results of its root', async () => {
    const { root, run, close } = await setup({ maxDiffThreshold: 0.02 });
    const chromium = fakeProject(root, 'chromium', 'chromium');
    const webkit = fakeProject(root, 'ui (webkit)', 'webkit');

    expect(await run(chromium)).toMatchObject({ status: 'created' });
    // same baseline: the default imagesPath has no {browser} in it
    expect(await run(webkit, {}, { name: 'webdriverio' })).toMatchObject({
      status: 'passed',
    });
    await close();

    const results = path.join(root, 'test-results');
    expect(fs.readdirSync(results).sort()).toEqual([
      'visual-regression-manifest.vitest.chromium.json',
      'visual-regression-manifest.vitest.ui-webkit.json',
    ]);
    const manifest = readManifestFile(
      path.join(results, 'visual-regression-manifest.vitest.chromium.json'),
    );
    expect(validateManifest(manifest)).toEqual([]);
    expect(manifest).toMatchObject({
      tool: { name: PACKAGE_NAME, config: { maxDiffThreshold: 0.02 } },
      runner: {
        name: 'vitest',
        version: '5.1.2',
        configFile: '../vitest.config.ts',
        extra: {
          vitest: { mode: 'run', project: 'chromium', retries: 2, root: '..' },
        },
      },
      target: {
        browser: { name: 'chromium', version: '131.0.0.0', headless: true },
        viewport: { width: 640, height: 400 },
      },
    });
    // a provider that does not expose its browser: no version is made up
    const other = readManifestFile(
      path.join(results, 'visual-regression-manifest.vitest.ui-webkit.json'),
    );
    expect(other.target?.browser).toEqual({ name: 'webkit', headless: true });
    expect(other.entries[0].renderer).toEqual({
      backend: 'native',
      browser: 'webkit',
    });
  });

  it('puts the project into a configured manifest path, and writes none when turned off', async () => {
    const configured = await setup({ manifestPath: 'reports/run.json' });
    await configured.run(fakeProject(configured.root, 'chromium', 'chromium'));
    expect(fs.readdirSync(path.join(configured.root, 'reports'))).toEqual([
      'run.chromium.json',
    ]);
    expect(
      readManifestFile(
        path.join(configured.root, 'reports', 'run.chromium.json'),
      ).tool.config,
    ).toEqual({ manifestPath: 'reports/run.json' });

    const off = await setup({ manifestPath: false });
    expect(
      await off.run(fakeProject(off.root, 'chromium', 'chromium')),
    ).toMatchObject({ status: 'created' });
    expect(fs.readdirSync(off.root)).toEqual(['src']);
  });

  it('gives every shard its own manifest', async () => {
    const { root, run, close } = await setup();
    await run(
      fakeProject(root, 'chromium', 'chromium', { index: 2, count: 3 }),
    );
    await close();
    expect(fs.readdirSync(path.join(root, 'test-results'))).toEqual([
      'visual-regression-manifest.vitest.chromium.shard-2-of-3.json',
    ]);
  });

  it('removes the manifest an earlier run left for the project', async () => {
    const { root, configure } = await setup();
    const results = path.join(root, 'test-results');
    const mine = path.join(
      results,
      'visual-regression-manifest.vitest.chromium.json',
    );
    const other = path.join(
      results,
      'visual-regression-manifest.playwright.w0.json',
    );
    fs.mkdirSync(results);
    fs.writeFileSync(mine, '{}');
    fs.writeFileSync(other, '{}');
    configure(fakeProject(root, 'chromium', 'chromium'));
    // registered once for the Vitest instance, however many projects it has
    configure(fakeProject(root, 'firefox', 'firefox'));
    expect(fs.existsSync(mine)).toBe(false);
    expect(fs.existsSync(other)).toBe(true);
  });

  it('needs a test file', async () => {
    const { root, run } = await setup();
    await expect(
      run(fakeProject(root, 'chromium', 'chromium'), {}, undefined, ''),
    ).rejects.toThrow(/called from a test/);
  });

  it('tells once per run about baselines without a page layout', async () => {
    const { root, run } = await setup();
    const project = fakeProject(root, 'chromium', 'chromium');
    const shots = path.join(root, 'src', '__image_snapshots__');
    fs.mkdirSync(shots, { recursive: true });
    for (const name of ['card_#0.png', 'card_#1.png'])
      fs.writeFileSync(
        path.join(shots, name),
        Buffer.from(screenshot, 'base64'),
      );
    const layout = {
      size: { width: 125, height: 125 },
      count: 1,
      root: { tag: 'body', rect: [0, 0, 125, 125], kids: [] } as never,
    };
    const write = vi
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);
    try {
      await run(project, { layout });
      await run(project, { layout, index: 1 });
      expect(write).toHaveBeenCalledTimes(1);
      expect(write).toHaveBeenCalledWith(
        expect.stringMatching(
          /^\[pixsame\] Some baselines were saved before page layouts were recorded/,
        ),
      );
    } finally {
      write.mockRestore();
    }
  });
});

const call = <K extends 'config' | 'resolveId' | 'load'>(
  plugin: Plugin,
  hook: K,
  ...args: unknown[]
) => (plugin[hook] as (...a: unknown[]) => unknown)(...args);

describe('visualRegression', () => {
  it('registers the browser command and keeps the browser entry out of pre-bundling', () => {
    const config = call(visualRegression(), 'config') as {
      optimizeDeps: { exclude: string[] };
      test: { browser: { commands: Record<string, unknown> } };
    };
    expect(config.optimizeDeps.exclude).toEqual([PACKAGE_NAME]);
    expect(Object.keys(config.test.browser.commands)).toEqual([COMMAND_NAME]);
  });

  it('serves the runtime module and nothing else', () => {
    const plugin = visualRegression({ analysis: false });
    const resolved = call(plugin, 'resolveId', RUNTIME_MODULE_ID) as string;
    expect(resolved).toBe(`\0${RUNTIME_MODULE_ID}`);
    expect(call(plugin, 'resolveId', 'vitest')).toBeUndefined();
    expect(call(plugin, 'load', resolved)).toContain('"analysis":false');
    expect(call(plugin, 'load', '/some/file.ts')).toBeUndefined();
  });
});

describe('runtimeModuleSource', () => {
  it('is a module the browser can load: the options and a self-contained snapshot function', async () => {
    const source = runtimeModuleSource({
      screenshotConfig: { scale: 'css' } as never,
      deterministicRendering: false,
      // not for the browser
      imagesPath: 'shots',
      manifestPath: 'reports/run.json',
    });
    const module = (await import(
      `data:text/javascript,${encodeURIComponent(source)}`
    )) as { globalOptions: unknown; snapshotLayout: unknown };
    expect(module.globalOptions).toEqual({
      screenshotConfig: { scale: 'css' },
      deterministicRendering: false,
    });
    expect(module.snapshotLayout).toBeTypeOf('function');
    // nothing a compiler would turn into a reference to the outside
    expect(source).not.toMatch(/__name|__awaiter|__assign|require\(|exports\./);
  });
});

describe('the global screenshotConfig', () => {
  it('takes plain JSON, nested', () => {
    expect(() =>
      visualRegression({
        screenshotConfig: { scale: 'css', clip: { x: 0, y: 0 }, style: ['a'] },
      } as VisualRegressionOptions),
    ).not.toThrow();
    expect(() => visualRegression()).not.toThrow();
  });

  it('refuses what would be dropped or changed on the way to the browser', () => {
    for (const value of [() => 1, new Date(0), Number.NaN, 10n, new Map()])
      expect(() =>
        visualRegression({
          screenshotConfig: { scale: 'css', nested: [{ value }] },
        } as VisualRegressionOptions),
      ).toThrow(/has to be plain JSON/);
  });
});

describe('createSerializer', () => {
  it('runs the jobs of one key in order, and the keys side by side', async () => {
    const serialize = createSerializer();
    const log: string[] = [];
    const job = (name: string, ms: number) => async () => {
      log.push(`start ${name}`);
      await new Promise((resolve) => setTimeout(resolve, ms));
      log.push(`end ${name}`);
      return name;
    };
    const results = await Promise.all([
      serialize('a', job('a1', 30)),
      serialize('a', job('a2', 1)),
      serialize('b', job('b1', 1)),
    ]);
    expect(results).toEqual(['a1', 'a2', 'b1']);
    expect(log.indexOf('end a1')).toBeLessThan(log.indexOf('start a2'));
    expect(log.indexOf('start b1')).toBeLessThan(log.indexOf('end a1'));
  });

  it('keeps going after a job that failed', async () => {
    const serialize = createSerializer();
    const failing = serialize('a', () => Promise.reject(new Error('boom')));
    const next = serialize('a', async () => 'after');
    await expect(failing).rejects.toThrow('boom');
    await expect(next).resolves.toBe('after');
  });
});

describe('assertAccess', () => {
  const root = path.resolve('/project');
  const viteConfig = (allow: string[]) => ({
    config: {
      root,
      server: { fs: { strict: true, allow, deny: [] } },
      fsDenyGlob: () => false,
      safeModulePaths: new Set<string>(),
      rawFsDenyGlob: () => false,
    },
  });
  const project = (
    allowWrite: boolean | undefined,
    allow = [root],
    browserApi?: { allowWrite: boolean },
  ) =>
    ({
      config: { api: { allowWrite }, browser: { api: browserApi } },
      vite: viteConfig(allow),
      vitest: { config: { api: { allowWrite } }, vite: viteConfig(allow) },
    }) as unknown as TestProject;

  it('lets a file inside the allowed directories through', () => {
    expect(() =>
      assertAccess(project(true), path.join(root, 'src', 'a.png')),
    ).not.toThrow();
  });

  it('refuses when writing is turned off', () => {
    expect(() =>
      assertAccess(project(false), path.join(root, 'src', 'a.png')),
    ).toThrow(/api\.allowWrite/);
  });

  it('refuses when the browser server may not write (Vitest 4)', () => {
    expect(() =>
      assertAccess(
        project(true, [root], { allowWrite: false }),
        path.join(root, 'src', 'a.png'),
      ),
    ).toThrow(/api\.allowWrite/);
  });

  it('refuses a file outside what Vite may serve', () => {
    expect(() =>
      assertAccess(project(true), path.resolve('/elsewhere/a.png')),
    ).toThrow(/Access denied/);
  });
});
