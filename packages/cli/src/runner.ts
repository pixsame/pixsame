import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

export const RUNNERS = ['cypress', 'playwright', 'vitest'] as const;
export type Runner = (typeof RUNNERS)[number];

export const isRunner = (name: string | undefined): name is Runner =>
  RUNNERS.includes(name as Runner);

const EXTENSIONS = ['ts', 'js', 'mjs', 'cjs', 'mts', 'cts'];
const CONFIG: Record<Runner, string[]> = {
  cypress: ['ts', 'js', 'mjs', 'cjs'].map((ext) => `cypress.config.${ext}`),
  playwright: EXTENSIONS.map((ext) => `playwright.config.${ext}`),
  vitest: ['vitest', 'vite'].flatMap((name) =>
    EXTENSIONS.map((ext) => `${name}.config.${ext}`),
  ),
};

const VITEST_PACKAGE = '@pixsame/vitest-visual-regression-diff';

/**
 * Many projects have a Vitest or Vite config for unit tests next to their
 * Cypress or Playwright one. It only counts as the visual regression runner
 * when it names the pixsame package for Vitest.
 */
const usesPixsame = (file: string) => {
  try {
    return readFileSync(file, 'utf8').includes(VITEST_PACKAGE);
  } catch {
    return false;
  }
};

/** The runners that have a config file directly in `dir`. */
export const detectRunners = (dir: string): Runner[] =>
  RUNNERS.filter((runner) =>
    CONFIG[runner].some((name) => {
      const file = path.join(dir, name);
      return existsSync(file) && (runner !== 'vitest' || usesPixsame(file));
    }),
  );

/** A Vitest or Vite config is in `dir` but does not name the pixsame package, so it was not counted. */
export const hasOtherVitestConfig = (dir: string): boolean =>
  !detectRunners(dir).includes('vitest') &&
  CONFIG.vitest.some((name) => existsSync(path.join(dir, name)));

/** How to run a package's binary with the project's package manager, from its lockfile. */
export const execPrefix = (dir: string): string[] => {
  for (let at = path.resolve(dir); ; at = path.dirname(at)) {
    if (existsSync(path.join(at, 'pnpm-lock.yaml'))) return ['pnpm', 'exec'];
    if (existsSync(path.join(at, 'yarn.lock'))) return ['yarn'];
    if (
      existsSync(path.join(at, 'bun.lock')) ||
      existsSync(path.join(at, 'bun.lockb'))
    )
      return ['bunx'];
    if (path.dirname(at) === at) return ['npx'];
  }
};

/** The version of the Cypress installed for `dir`, or `undefined` when it cannot be found. */
export const cypressVersionOf = (dir: string): string | undefined => {
  try {
    const file = createRequire(path.join(path.resolve(dir), 'x.js')).resolve(
      'cypress/package.json',
    );
    return (JSON.parse(readFileSync(file, 'utf8')) as { version?: string })
      .version;
  } catch {
    return undefined;
  }
};

/** Cypress 15.10 added `--expose`; older versions take the same keys through `--env`. */
export const supportsExpose = (version: string): boolean => {
  const [major, minor] = version.split('.').map(Number);
  return major > 15 || (major === 15 && minor >= 10);
};

export type Plan = {
  /** The program and its arguments, to run in `cwd`. */
  command: string[];
  /** Variables to add to the environment (Playwright and Vitest have no command line switch for this). */
  env: Record<string, string>;
  cwd: string;
};

/** The one-run command that makes the runner replace baselines, so they get a page layout. */
export const updatePlan = ({
  runner,
  dir,
  failuresOnly,
  cypressVersion,
}: {
  runner: Runner;
  dir: string;
  failuresOnly: boolean;
  cypressVersion?: string;
}): Plan => {
  const value = failuresOnly ? 'failures-only' : 'true';
  const prefix = execPrefix(dir);
  if (runner === 'playwright')
    return {
      command: [...prefix, 'playwright', 'test'],
      env: { PIXSAME_UPDATE_IMAGES: value },
      cwd: dir,
    };
  if (runner === 'vitest')
    return {
      // `run`: without it Vitest stays in watch mode in a terminal
      command: [...prefix, 'vitest', 'run'],
      env: { PIXSAME_UPDATE_IMAGES: value },
      cwd: dir,
    };
  const flag =
    cypressVersion && supportsExpose(cypressVersion) ? '--expose' : '--env';
  return {
    command: [
      ...prefix,
      'cypress',
      'run',
      flag,
      `pluginVisualRegressionUpdateImages=${value}`,
    ],
    env: {},
    cwd: dir,
  };
};

const quote = (arg: string) =>
  /^[\w@%+=:,./-]+$/.test(arg) ? arg : `'${arg}'`;

/** The plan as one line to read or paste in a shell. */
export const show = ({ command, env }: Plan) =>
  [
    ...Object.entries(env).map(([key, value]) => `${key}=${value}`),
    ...command.map(quote),
  ].join(' ');
