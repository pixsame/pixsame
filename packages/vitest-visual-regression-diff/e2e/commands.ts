import fs from 'node:fs';
import path from 'node:path';
import {
  ANALYSIS_VERSION,
  layoutVersionOf,
  readLayout,
} from '@pixsame/analysis';
import {
  MANIFEST_SPEC_VERSION,
  readManifestFile,
  validateManifest,
} from 'visual-regression-manifest';
import type { BrowserCommand } from 'vitest/node';
import { manifestFileNameFor, manifestLabelFor } from '../src/index.js';

// What the smoke tests ask the Vitest process: the browser cannot look at the
// files `matchImage` leaves behind. Paths are absolute, as `matchImage` returns them.

const exists: BrowserCommand<[file: string], boolean> = (_ctx, file) =>
  fs.existsSync(file);

const remove: BrowserCommand<[files: string[]], void> = (_ctx, files) =>
  files.forEach((file) => fs.rmSync(file, { force: true }));

const layoutOf: BrowserCommand<
  [file: string],
  { current: boolean; layout: ReturnType<typeof readLayout> }
> = (_ctx, file) => {
  const png = fs.readFileSync(file);
  return {
    current: layoutVersionOf(png) === ANALYSIS_VERSION,
    layout: readLayout(png),
  };
};

const manifest: BrowserCommand<
  [],
  {
    file: string;
    errors: string[];
    specVersion: string;
    platform: string;
    manifest: ReturnType<typeof readManifestFile>;
  }
> = ({ project }) => {
  const file = path.join(
    project.config.root,
    'test-results',
    manifestFileNameFor(
      manifestLabelFor(project.name, project.config.browser.name),
    ),
  );
  const read = readManifestFile(file);
  return {
    file,
    errors: validateManifest(read).map(String),
    specVersion: MANIFEST_SPEC_VERSION,
    platform: process.platform,
    manifest: read,
  };
};

export const smokeCommands = {
  smokeExists: exists,
  smokeRemove: remove,
  smokeLayoutOf: layoutOf,
  smokeManifest: manifest,
};

type Command<T> =
  T extends BrowserCommand<infer Payload, infer Result>
    ? (...payload: Payload) => Promise<Awaited<Result>>
    : never;

declare module 'vitest/browser' {
  interface BrowserCommands {
    smokeExists: Command<typeof exists>;
    smokeRemove: Command<typeof remove>;
    smokeLayoutOf: Command<typeof layoutOf>;
    smokeManifest: Command<typeof manifest>;
  }
}
