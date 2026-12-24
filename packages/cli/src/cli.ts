import fs from 'node:fs';
import path from 'node:path';
import { defaults, type Io } from './io';
import { findBaselines, type Report } from './baselines';
import { init, INIT_HELP } from './init';
import { reviewReport, startReview } from './review';
import { snap, SNAP_HELP } from './snap/snap';
import {
  cypressVersionOf,
  detectRunners,
  hasOtherVitestConfig,
  isRunner,
  RUNNERS,
  show,
  updatePlan,
  type Plan,
  type Runner,
} from './runner';

const HELP = `pixsame <command>

Commands:
  baselines [dir...]   Find baselines that lack the page layout of this version
                       (default: the project directory)
    --update           Run your tests once so the runner replaces them
    --failures-only    With --update: replace only the baselines that fail
    --yes              With --update: do not ask before running
    --runner <name>    cypress, playwright or vitest (default: found from the
                       config)
    --dir <path>       The directory with the runner config (default: here)
    --cypress-version  Cypress version, when it is not installed there
    --json             Print the report as JSON

  review [dir...]      Open a page to look at the failed comparisons of the last
                       run (from its manifests below dir, default: here) and
                       replace baselines
    --port <n>         Port to serve on (default: a free one)
    --no-open          Print the address, do not open a browser
    --out <file>       Write the page as one HTML file instead (a report to
                       keep; it cannot replace baselines)
    --repo-root <dir>  Apply the manifests' paths to this repository (default: the
                       directory of each manifest file)

${SNAP_HELP}

${INIT_HELP}

Run baselines in the directory with cypress.config.*, playwright.config.* or
vitest.config.* (or vite.config.*). A Vitest or Vite config counts only when it
names @pixsame/vitest-visual-regression-diff; otherwise pass --runner vitest.
`;

export type { Io } from './io';

const lacking = ({ counts }: Report) => counts.missing + counts.outdated;

const text = (report: Report, plan?: Plan) => {
  const { analysisVersion, counts, baselines } = report;
  const stale = baselines.filter(({ status }) => status !== 'current');
  if (baselines.length === 0) return 'No baselines found.';
  if (stale.length === 0)
    return `All ${baselines.length} baselines have the page layout (version ${analysisVersion}).`;
  return [
    `${stale.length} of ${baselines.length} baselines lack the page layout (version ${analysisVersion}): ${counts.missing} without one, ${counts.outdated} from another version.`,
    ...stale.map(
      ({ file, status, version }) =>
        `  ${file}  ${status === 'missing' ? 'no layout' : `layout v${version}`}`,
    ),
    '',
    'They still compare. They get the layout when your tests replace them. Let the CLI run them:',
    '  npx pixsame baselines --update',
    '',
    'If that does not work, run the command yourself:',
    ...(plan
      ? [`  ${show(plan)}`]
      : [
          '  Cypress     npx cypress run --expose pluginVisualRegressionUpdateImages=true  (--env before Cypress 15.10)',
          '  Playwright  PIXSAME_UPDATE_IMAGES=true npx playwright test',
          '  Vitest      PIXSAME_UPDATE_IMAGES=true npx vitest run',
        ]),
  ].join('\n');
};

type Flags = {
  json: boolean;
  update: boolean;
  failuresOnly: boolean;
  yes: boolean;
  runner?: string;
  dir?: string;
  cypressVersion?: string;
  rest: string[];
  unknown?: string;
};

const BOOLEAN = {
  '--json': 'json',
  '--update': 'update',
  '--failures-only': 'failuresOnly',
  '--yes': 'yes',
} as const;
const VALUE = {
  '--runner': 'runner',
  '--dir': 'dir',
  '--cypress-version': 'cypressVersion',
} as const;

const parse = (args: string[]): Flags => {
  const flags: Flags = {
    json: false,
    update: false,
    failuresOnly: false,
    yes: false,
    rest: [],
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg in BOOLEAN) flags[BOOLEAN[arg as keyof typeof BOOLEAN]] = true;
    else if (arg in VALUE) flags[VALUE[arg as keyof typeof VALUE]] = args[++i];
    else if (arg.startsWith('--')) flags.unknown ??= arg;
    else flags.rest.push(arg);
  }
  return flags;
};

class Stop extends Error {
  constructor(
    message: string,
    readonly code = 1,
  ) {
    super(message);
  }
}

/** Where the runner's config is, which runner it is and the Cypress version: found, or asked of the user. */
const resolveTarget = async (flags: Flags, io: Io) => {
  const need = (what: string, flag: string) =>
    new Stop(`${what}. Pass ${flag}, or run this in a terminal.`, 2);
  let dir = path.resolve(io.cwd, flags.dir ?? '.');
  let found = detectRunners(dir);
  while (found.length === 0 && !flags.runner) {
    // a Vitest config for unit tests is common, so it only counts with the package in it
    const missing = hasOtherVitestConfig(dir)
      ? `No Cypress or Playwright config in ${dir}, and the Vitest config there does not name @pixsame/vitest-visual-regression-diff (if it is the one, pass --runner vitest)`
      : `No Cypress, Playwright or Vitest config in ${dir}`;
    if (!io.ask) throw need(missing, '--dir <path> or --runner');
    const answer = await io.ask(
      `${missing}.\nPath to the directory that has it (empty to cancel):`,
    );
    if (!answer) throw new Stop('Cancelled.');
    dir = path.resolve(io.cwd, answer);
    found = detectRunners(dir);
  }
  const asked = flags.runner;
  if (asked !== undefined && !isRunner(asked))
    throw new Stop(
      `Unknown runner "${asked}": use ${RUNNERS.slice(0, -1).join(', ')} or ${RUNNERS.at(-1)}.`,
      2,
    );
  let runner: Runner | undefined = asked;
  if (!runner) {
    if (found.length === 1) runner = found[0];
    else if (!io.ask)
      throw need(
        `More than one runner has a config here (${found.join(', ')})`,
        '--runner <name>',
      );
    else {
      const answer = await io.ask(
        `More than one runner has a config here. Which runner? (${found.join('/')})`,
      );
      if (!isRunner(answer) || !found.includes(answer))
        throw new Stop('Cancelled.');
      runner = answer;
    }
  }
  let cypressVersion: string | undefined;
  if (runner === 'cypress') {
    cypressVersion = flags.cypressVersion ?? cypressVersionOf(dir);
    if (!cypressVersion) {
      if (!io.ask)
        throw need(
          'Cypress is not installed there, so its version is unknown',
          '--cypress-version <x.y.z>',
        );
      cypressVersion = await io.ask(
        'Cypress is not installed there. Its version (e.g. 15.10.0):',
      );
      if (!/^\d+\.\d+/.test(cypressVersion)) throw new Stop('Cancelled.');
    }
  }
  return { dir, runner, cypressVersion };
};

/** Runs the CLI; returns the exit code. */
export const run = async (
  argv: string[],
  io: Io = defaults(),
): Promise<number> => {
  const [command, ...rest] = argv;
  if (command === 'review') return review(rest, io);
  if (command === 'snap') return snap(rest, io);
  if (command === 'init') return init(rest, io);
  if (command !== 'baselines') {
    io.out(HELP);
    return command === undefined || command === '--help' || command === '-h'
      ? 0
      : 1;
  }
  const flags = parse(rest);
  if (flags.unknown) {
    io.out(`Unknown option ${flags.unknown}\n\n${HELP}`);
    return 1;
  }
  try {
    // without --update a missing config only means there is no command to propose
    const target = await (flags.update
      ? resolveTarget(flags, io)
      : Promise.resolve(undefined));
    const quiet = !flags.update
      ? await resolveTarget(
          { ...flags, update: true },
          { ...io, ask: undefined },
        ).catch(() => undefined)
      : undefined;
    const known = target ?? quiet;
    const plan =
      known && updatePlan({ ...known, failuresOnly: flags.failuresOnly });
    const roots =
      flags.rest.length > 0
        ? flags.rest
        : [known?.dir ?? path.resolve(io.cwd, flags.dir ?? '.')];
    const report = await findBaselines(roots, io.cwd);
    io.out(flags.json ? JSON.stringify(report, null, 2) : text(report, plan));
    if (flags.update && plan) {
      if (lacking(report) === 0) return 0;
      io.out(
        `\nThis replaces ${flags.failuresOnly ? 'the failing baselines' : 'every baseline'} in the run, not only these ones.`,
      );
      if (!flags.yes) {
        if (!io.ask)
          throw new Stop(
            'Add --yes to run it without a terminal to ask in.',
            2,
          );
        const answer = await io.ask(`Run \`${show(plan)}\` now? [y/N]`);
        if (!/^y(es)?$/i.test(answer)) throw new Stop('Not run.');
      }
      const code = await io.exec(plan);
      if (code !== 0) {
        io.out(`The test run exited with ${code}.`);
        return code;
      }
      const after = await findBaselines(roots, io.cwd);
      io.out(text(after));
      return lacking(after) > 0 ? 1 : 0;
    }
    return 0;
  } catch (error) {
    if (!(error instanceof Stop)) throw error;
    io.out(error.message);
    return error.code;
  }
};

const review = async (args: string[], io: Io): Promise<number> => {
  const roots: string[] = [];
  let port: number | undefined;
  let repoRoot: string | undefined;
  let open = true;
  let out: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--no-open') open = false;
    else if (arg === '--out') out = args[++i];
    else if (arg === '--port') port = Number(args[++i]);
    else if (arg === '--repo-root') repoRoot = args[++i];
    else if (arg.startsWith('--')) {
      io.out(`Unknown option ${arg}\n\n${HELP}`);
      return 1;
    } else roots.push(arg);
  }
  if (port !== undefined && !(port >= 0 && port < 65536)) {
    io.out('--port needs a number from 0 to 65535.');
    return 2;
  }
  if (out !== undefined) {
    if (!out || out.startsWith('--')) {
      io.out('--out needs a file name, e.g. --out report.html');
      return 2;
    }
    try {
      const { html, count } = reviewReport(
        (roots.length > 0 ? roots : ['.']).map((root) =>
          path.resolve(io.cwd, root),
        ),
      );
      const file = path.resolve(io.cwd, out);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, html);
      io.out(
        `${count === 0 ? 'No failed comparisons' : `${count} failed comparison${count === 1 ? '' : 's'}`} written to ${path.relative(io.cwd, file) || file}`,
      );
      return 0;
    } catch (error) {
      io.out(error instanceof Error ? error.message : String(error));
      return 2;
    }
  }
  try {
    const session = await startReview({
      roots: (roots.length > 0 ? roots : ['.']).map((root) =>
        path.resolve(io.cwd, root),
      ),
      port,
      repoRoot: repoRoot ? path.resolve(io.cwd, repoRoot) : undefined,
    });
    const items = session.items();
    if (items.length === 0) {
      io.out(
        'No failed comparisons found in the manifests below here. Run your tests first, or pass the directory that has the visual-regression-manifest*.json files.',
      );
      await session.close();
      return 0;
    }
    io.out(
      `${items.length} comparison${items.length === 1 ? '' : 's'} to look at: ${session.url}`,
    );
    io.out('Press Ctrl-C to stop.');
    if (open) io.open(session.url);
    await io.wait();
    await session.close();
    return 0;
  } catch (error) {
    io.out(error instanceof Error ? error.message : String(error));
    return 2;
  }
};
