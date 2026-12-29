<p align="center">
  <a href="https://pixsame.com">
    <img src="https://raw.githubusercontent.com/pixsame/pixsame/main/assets/pixsame/pixsame-lockup-adaptive.svg" alt="pixsame logo" height="84">
  </a>
</p>

<h1 align="center">pixsame</h1>

<p align="center">Command line for pixsame: review failed comparisons, refresh old baselines and check what an edit changed.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/pixsame"><img src="https://img.shields.io/npm/v/pixsame.svg" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/pixsame"><img src="https://img.shields.io/npm/dm/pixsame.svg" alt="npm downloads"></a>
  <a href="https://github.com/pixsame/pixsame/actions/workflows/ci.yml"><img src="https://github.com/pixsame/pixsame/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status"></a>
  <a href="https://github.com/pixsame/pixsame/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/pixsame.svg" alt="MIT license"></a>
</p>

<p align="center">
  <a href="https://pixsame.com/docs/getting-started/old-baselines">Docs</a> ·
  <a href="#install">Install</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#commands">Commands</a> ·
  <a href="https://github.com/pixsame/pixsame/issues">Issues</a> ·
  <a href="https://github.com/pixsame/pixsame/discussions">Discussions</a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/pixsame/pixsame/main/packages/cli/docs/hero.gif" alt="pixsame snap before and after an edit: it names the change outside the element you meant to change and exits with 1" width="800">
</p>

## Why pixsame

- **Works with every pixsame runner.** `review` reads the run manifest that the Cypress, Playwright and Vitest packages write, and `baselines` finds the right command for each.
- **No test needed to see a change.** `snap` says what changed on a page since you started editing. It is made for coding agents and for a quick check by hand.
- **Local.** The review page is served on `127.0.0.1` behind a random token and goes away with Ctrl-C. Nothing is uploaded.

## Install

Run it without installing, in the directory with your `cypress.config.*`, `playwright.config.*` or `vitest.config.*`:

```bash
npx pixsame review
```

Or add it to the project:

```bash
npm i -D pixsame
```

Needs Node.js >= 20.9. `snap` uses the Chrome installed on your machine and downloads nothing.

## Quick start

After a failed test run, look at the failures and replace the baselines you accept:

```bash
npx pixsame review
```

For each failed comparison the page shows the sentence that says what changed, then the baseline, the new screenshot and the diff, and a Replace button. `npx pixsame review --out report.html` writes the same page as one file, to keep or to upload from CI.

## Commands

| Command              | What it does                                                                                                                                  |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `review [dir...]`    | Opens a page to look at the failed comparisons of the last run and replace baselines. Works for any run that left a manifest.                 |
| `baselines [dir...]` | Finds baselines saved before the page layout was recorded in them. `--update` refreshes them through your test runner.                        |
| `snap <url>`         | Captures a page, and on the next call says what is different. `--only <css>` names the element you meant to change and flags everything else. |
| `snap --check`       | Captures again every page of this session and prints what changed since it was last looked at.                                                |
| `init`               | Copies the agent skills into `.claude/skills`. `--hook` adds a Claude Code Stop hook.                                                         |

Old baselines keep working: they compare, and are described from the pixels alone. See [Old baselines](https://pixsame.com/docs/getting-started/old-baselines).

## `snap <url>`

Options and exit codes of `snap`:

| Option                   | What it does                                              |
| ------------------------ | --------------------------------------------------------- |
| `--selector <css>`       | Capture one element instead of the window.                |
| `--viewport <WxH>`       | Window size, repeatable (default `1280x800`).             |
| `--storage-state <file>` | A Playwright storage state, for pages behind a login.     |
| `--only <css>`           | The element you meant to change, repeatable.              |
| `--reset`                | Forget the first capture of this page and take a new one. |
| `--json`                 | Print the result as JSON.                                 |

| Code | Meaning                                                                                     |
| ---- | ------------------------------------------------------------------------------------------- |
| `0`  | The capture worked: first capture, no change, or changes (all inside `--only`, when given). |
| `1`  | With `--only`: something outside the named elements changed.                                |
| `2`  | The command or the setup is wrong; the message says what to do.                             |

Captures live in `.pixsame/snaps/`, which ignores itself in git. Every capture is taken twice, and what differs between the two (a clock, a carousel) is left out.

## For coding agents

`npx pixsame init` copies the `pixsame-verify` skill, which teaches an agent the loop: capture before editing, edit, capture with `--only`, fix what is marked `OUTSIDE:`. `--hook` adds a Stop hook so an agent that captured a page and never looked again is told before it finishes. Skills follow the [Agent Skills](https://agentskills.io) format. The [benchmark](https://github.com/pixsame/pixsame/blob/main/benchmark/README.md) measures how much this helps.

## Part of pixsame

| Package                                                                                                                          | For                                                         |
| -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`@pixsame/cypress-plugin-visual-regression-diff`](https://www.npmjs.com/package/@pixsame/cypress-plugin-visual-regression-diff) | Cypress                                                     |
| [`@pixsame/playwright-visual-regression-diff`](https://www.npmjs.com/package/@pixsame/playwright-visual-regression-diff)         | Playwright                                                  |
| [`@pixsame/vitest-visual-regression-diff`](https://www.npmjs.com/package/@pixsame/vitest-visual-regression-diff)                 | Vitest browser mode                                         |
| [`@pixsame/analysis`](https://www.npmjs.com/package/@pixsame/analysis)                                                           | The "what changed, in words" engine the three above share   |
| [`pixsame`](https://www.npmjs.com/package/pixsame)                                                                               | Command line: review runs, refresh baselines, check an edit |
| [GitHub App](https://github.com/pixsame/github-app)                                                                              | Review and approve in a pull request                        |

## Contributing

Bug reports and pull requests are welcome. Start with [CONTRIBUTING.md](https://github.com/pixsame/pixsame/blob/main/CONTRIBUTING.md). For a security problem, see [SECURITY.md](https://github.com/pixsame/pixsame/blob/main/SECURITY.md).

## License

[MIT](https://github.com/pixsame/pixsame/blob/main/LICENSE) © [pixsame](https://pixsame.com)
