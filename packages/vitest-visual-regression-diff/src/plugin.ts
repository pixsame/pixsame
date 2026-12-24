import fs from 'node:fs';
import { snapshotLayout } from '@pixsame/analysis';
import type { Comparer } from 'visual-regression-compare';
import type { Plugin } from 'vitest/config';
import {
  isFileLoadingAllowed,
  type BrowserCommand,
  type BrowserCommandContext,
  type TestProject,
} from 'vitest/node';
import { createComparison } from './compare.js';
import { COMMAND_NAME, PACKAGE_NAME, RUNTIME_MODULE_ID } from './constants.js';
import {
  createManifestWriter,
  manifestLabelFor,
  manifestPathFor,
  rendererFor,
} from './manifest.utils.js';
import { runMatchImage } from './matchImage.js';
import { serialisable } from './serialise.js';
import type {
  MatchImagePayload,
  MatchImageResponse,
  VisualRegressionOptions,
} from './types.js';

const RESOLVED_RUNTIME_MODULE_ID = `\0${RUNTIME_MODULE_ID}`;

/**
 * The module the browser side imports. The snapshot function is shipped as
 * source: it is self-contained, and this way the browser loads no CommonJS.
 */
export const runtimeModuleSource = ({
  screenshotConfig,
  deterministicRendering,
  analysis,
}: VisualRegressionOptions) =>
  [
    `export const globalOptions = ${JSON.stringify({ screenshotConfig, deterministicRendering, analysis })};`,
    `export const snapshotLayout = ${snapshotLayout.toString()};`,
  ].join('\n');

/**
 * The global `screenshotConfig` reaches the browser as JSON. A function, a
 * `Date` or `NaN` would be dropped or changed on the way without a word, so
 * it is refused here; such a value can be passed per call.
 */
export const assertPlainJson = (screenshotConfig: unknown) => {
  if (screenshotConfig === undefined) return;
  const asJson = () => {
    try {
      return JSON.stringify(screenshotConfig);
    } catch {
      return undefined; // a bigint or a value inside itself
    }
  };
  if (JSON.stringify(serialisable(screenshotConfig)) !== asJson())
    throw new Error(
      '[pixsame] `screenshotConfig` of visualRegression() has to be plain JSON (strings, numbers, booleans, null, arrays and plain objects): it is sent to the browser. Pass other values in the `screenshotConfig` of a matchImage call.',
    );
};

/** Runs the jobs of one key one after another, in the order they were asked for. */
export const createSerializer = () => {
  const tails = new Map<string, Promise<unknown>>();
  return <T>(key: string, job: () => Promise<T>): Promise<T> => {
    const run = (tails.get(key) ?? Promise.resolve()).then(job, job);
    const tail = run.catch(() => undefined);
    tails.set(key, tail);
    void tail.then(() => {
      if (tails.get(key) === tail) tails.delete(key);
    });
    return run;
  };
};

const browserVersionOf = (provider: unknown): string | undefined => {
  // the Playwright provider keeps its `Browser`; other providers do not say
  const browser = (provider as { browser?: { version?: () => unknown } | null })
    .browser;
  const version =
    typeof browser?.version === 'function' ? browser.version() : undefined;
  return typeof version === 'string' && version ? version : undefined;
};

/**
 * The checks Vitest applies to the files its own browser commands touch:
 * writing has to be allowed (`api.allowWrite`, off when the server is exposed
 * to the network) and the path has to be inside what Vite may serve
 * (`server.fs`).
 */
export const assertAccess = (project: TestProject, file: string) => {
  // Vitest 4 keeps the setting of the browser server under `browser.api`
  const apis = [project.config, project.vitest.config].flatMap((config) => [
    config.api,
    (config.browser as { api?: { allowWrite?: boolean } } | undefined)?.api,
  ]);
  if (apis.some((api) => api?.allowWrite === false))
    throw new Error(
      `[pixsame] Cannot write "${file}": file writing is disabled (\`api.allowWrite\`), which is the default when the Vitest server is exposed to the network.`,
    );
  const normalized = file.replace(/\\/g, '/');
  // Vite types the first argument as an environment's config; Vitest passes the server's
  type FsConfig = Parameters<typeof isFileLoadingAllowed>[0];
  if (
    !isFileLoadingAllowed(project.vite.config as FsConfig, normalized) &&
    !isFileLoadingAllowed(project.vitest.vite.config as FsConfig, normalized)
  )
    throw new Error(
      `[pixsame] Access denied to "${file}": it is outside the directories Vite may serve. See \`server.fs.allow\` in the Vite config.`,
    );
};

type ProjectState = { comparer: Comparer };

/**
 * `visualRegression()` for the `plugins` of a Vitest config: registers the
 * browser command behind `matchImage` and serves its browser-side runtime.
 * The options are the global `matchImage` defaults, plus `manifestPath`.
 */
export const visualRegression = (
  options: VisualRegressionOptions = {},
): Plugin => {
  // commands run in the Vitest process, whichever browser instance or test
  // file calls them, so the state of a run lives here
  const projects = new Map<TestProject, ProjectState>();
  const serialize = createSerializer();
  let noticed = false;
  const closing = new WeakSet<object>();
  const { manifestPath, ...matchImageOptions } = options;
  assertPlainJson(matchImageOptions.screenshotConfig);

  const manifestFileOf = (project: TestProject) =>
    manifestPathFor(manifestPath, {
      rootDir: project.config.root,
      label: manifestLabelFor(
        project.name,
        project.config.browser.name,
        project.vitest.config.shard,
      ),
    });

  const stateFor = (context: BrowserCommandContext): ProjectState => {
    const { project } = context;
    let state = projects.get(project);
    if (!state) {
      const rootDir = project.config.root;
      const browserName = project.config.browser.name;
      const file = manifestFileOf(project);
      const retry = project.config.retry;
      const shard = project.vitest.config.shard;
      const writer = file
        ? createManifestWriter(file, {
            rootDir,
            configFile: project.vite.config.configFile || undefined,
            vitestVersion: project.vitest.version,
            projectName: project.name,
            provider: context.provider.name,
            browser: {
              name: browserName,
              version: browserVersionOf(context.provider),
              headless: project.config.browser.headless,
            },
            viewport: project.config.browser.viewport,
            mode: project.vitest.config.watch ? 'watch' : 'run',
            ...(typeof retry === 'number' && { retries: retry }),
            ...(shard && { shard: { index: shard.index, count: shard.count } }),
            options: {
              ...matchImageOptions,
              ...(manifestPath !== undefined && { manifestPath }),
            },
          })
        : null;
      state = { comparer: createComparison(writer, { rootDir }) };
      projects.set(project, state);
    }
    return state;
  };

  const matchImage: BrowserCommand<
    [MatchImagePayload],
    Promise<MatchImageResponse>
  > = async (context, payload) => {
    const { project, testPath } = context;
    if (!testPath)
      throw new Error('[pixsame] matchImage has to be called from a test.');
    const browser = {
      name: project.config.browser.name,
      version: browserVersionOf(context.provider),
      headless: project.config.browser.headless,
    };
    return runMatchImage(
      {
        rootDir: project.config.root,
        testPath,
        browser,
        projectName: project.name,
        renderer: rendererFor(browser.name, browser.version),
        comparer: stateFor(context).comparer,
        globals: matchImageOptions,
        assertAccess: (file) => assertAccess(project, file),
        serialize,
        onOldBaseline: (notice) => {
          if (noticed) return;
          noticed = true;
          process.stderr.write(`[pixsame] ${notice}\n`);
        },
      },
      payload,
    );
  };

  return {
    name: 'pixsame:vitest-visual-regression-diff',
    config: () => ({
      // The browser entry imports `vitest/browser` and the runtime module,
      // which only exist inside the Vitest server: Vite must not pre-bundle it.
      optimizeDeps: { exclude: [PACKAGE_NAME] },
      test: { browser: { commands: { [COMMAND_NAME]: matchImage } } },
    }),
    resolveId: (id) =>
      id === RUNTIME_MODULE_ID ? RESOLVED_RUNTIME_MODULE_ID : undefined,
    load: (id) =>
      id === RESOLVED_RUNTIME_MODULE_ID
        ? runtimeModuleSource(matchImageOptions)
        : undefined,
    configureVitest({ vitest, project }) {
      // The manifest of an earlier run would otherwise stay when this run
      // takes no screenshot, and still list that run's failures.
      const stale = project.config.browser?.enabled && manifestFileOf(project);
      if (stale) fs.rmSync(stale, { force: true });
      // Vitest calls this once per project, and again after a config restart
      if (closing.has(vitest)) return;
      closing.add(vitest);
      vitest.onClose(async () => {
        const open = [...projects.values()];
        projects.clear();
        await Promise.all(open.map(({ comparer }) => comparer.close()));
      });
    },
  };
};
