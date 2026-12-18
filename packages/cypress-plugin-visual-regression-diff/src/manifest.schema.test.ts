import { it, expect, describe, beforeEach } from 'vitest';
import path from 'path';
import { promises as fs, readFileSync } from 'fs';
import { dir, setGracefulCleanup } from 'tmp-promise';
import {
  MANIFEST_SPEC_VERSION,
  manifestSchema,
  validateAgainst,
  type Manifest,
} from 'visual-regression-manifest';
import {
  approveImageTask,
  compareImagesTask,
  type CompareImagesCfg,
} from './task.hook';
import { getManifestPath, resetManifest } from './manifest.utils';

setGracefulCleanup();

const fixtures = path.resolve(__dirname, '..', '__tests__', 'fixtures');

/** What the browser side sends with every comparison (see `commands.ts`). */
const target = {
  kind: 'browser',
  os: { name: 'linux' },
  arch: 'x64',
  browser: { name: 'electron', version: '130', headless: true },
  viewport: { width: 1000, height: 660 },
};
const options = {
  imagesPath: '{spec_path}/shots',
  createMissingImages: true,
  updateImages: false,
  forceDeviceScaleFactor: true,
  screenshotConfig: {},
};

describe('the manifest the plugin writes', () => {
  beforeEach(() => resetManifest({}, undefined, {}));

  it('validates against the JSON Schema of the manifest spec', async () => {
    const { path: projectRoot } = await dir();
    const config = {
      projectRoot,
      screenshotsFolder: path.join(projectRoot, 'cypress', 'screenshots'),
      configFile: path.join(projectRoot, 'cypress.config.ts'),
      testingType: 'e2e',
      version: '16.1.0',
      baseUrl: 'http://localhost:3000',
      viewportWidth: 1000,
      viewportHeight: 660,
      isTextTerminal: true,
      expose: { pluginVisualRegressionMaxDiffThreshold: 0.5 },
      env: {},
    } as unknown as Cypress.PluginConfigOptions;
    // a run with everything `before:run` knows, on CI
    resetManifest(
      config,
      {
        cypressVersion: '16.1.0',
        browser: {
          name: 'electron',
          family: 'chromium',
          version: '130',
          isHeadless: true,
        } as Cypress.Browser,
        specs: [{ relative: 'cypress/e2e/home.cy.ts' }] as Cypress.Spec[],
        specPattern: 'cypress/e2e/**/*.cy.ts',
        system: { osName: 'linux', osVersion: 'Ubuntu - 24.04' },
        runUrl: 'https://cloud.cypress.io/runs/1',
        group: 'g',
        tag: 't',
        parallel: false,
      },
      { GITHUB_ACTIONS: 'true', GITHUB_REPOSITORY: 'o/r' },
    );

    // the same comparison in each status the plugin writes
    const shots = path.join(projectRoot, 'cypress', 'e2e', 'shots');
    const shot = async (
      name: string,
      { actual, baseline }: { actual: string; baseline?: string },
      overrides: Partial<CompareImagesCfg> = {},
    ) => {
      const imgNew = path.join(shots, `${name}.actual.png`);
      const imgOld = path.join(shots, `${name}.png`);
      await fs.mkdir(shots, { recursive: true });
      await fs.copyFile(path.join(fixtures, actual), imgNew);
      if (baseline) await fs.copyFile(path.join(fixtures, baseline), imgOld);
      const cfg: CompareImagesCfg = {
        imgNew,
        imgOld,
        scaleFactor: 1,
        title: name,
        createMissingImages: true,
        updateImages: false,
        maxDiffThreshold: 0.01,
        diffConfig: { threshold: 0.1 },
        specPath: 'cypress/e2e/home.cy.ts',
        testTitlePath: ['home', name],
        currentRetryNumber: 0,
        target,
        options,
        ...overrides,
      };
      await compareImagesTask(config, cfg);
      return cfg;
    };
    await shot('same', {
      actual: 'screenshot.png',
      baseline: 'screenshot.png',
    });
    const failed = await shot('changed', {
      actual: 'screenshot.actual.png',
      baseline: 'screenshot.png',
    });
    await shot('fresh', { actual: 'screenshot.png' });
    await shot(
      'missing',
      { actual: 'screenshot.png' },
      {
        createMissingImages: false,
      },
    );
    await shot(
      'updated',
      { actual: 'screenshot.actual.png', baseline: 'screenshot.png' },
      { updateImages: true },
    );
    await approveImageTask(config, {
      img: failed.imgNew,
      imgOld: failed.imgOld,
      specPath: failed.specPath,
    });

    const manifest = JSON.parse(
      readFileSync(getManifestPath(config) as string, 'utf8'),
    ) as Manifest;

    expect(manifest.specVersion).toBe(MANIFEST_SPEC_VERSION);
    expect(manifest.specVersion).toBe('1.0.0-beta.3');
    expect(manifest.entries.map((e) => e.status).sort()).toEqual([
      'approved',
      'created',
      'missing-baseline',
      'passed',
      'updated',
    ]);
    expect(validateAgainst(manifestSchema, manifest)).toEqual([]);
    // the shape that replaced `platform`, `projectRoot` and `options`
    for (const gone of ['platform', 'projectRoot', 'options']) {
      expect(manifest).not.toHaveProperty(gone);
    }
    expect(manifest.host?.os.name).toBe(process.platform);
    expect(manifest.target?.browser?.name).toBe('electron');
  });
});
