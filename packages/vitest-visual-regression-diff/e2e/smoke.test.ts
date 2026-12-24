import { afterEach, describe, expect, test } from 'vitest';
import { commands, page } from 'vitest/browser';
import { matchImage } from '../src/browser.js';
// only for the types of the smoke commands; the module itself is Node code
import type {} from './commands.js';

const css = (accent: string) => `
  body { margin: 0; font: 24px/1.4 Arial, sans-serif; background: #fafafa; color: #222; }
  main { padding: 32px; }
  .card { border: 2px solid ${accent}; border-radius: 12px; padding: 16px; width: 320px; }
  .caret { caret-color: red; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .spinner { width: 24px; height: 24px; border: 4px solid ${accent}; border-top-color: transparent; border-radius: 50%; animation: spin 1s linear infinite; }
`;

const style = document.createElement('style');
document.head.append(style);

const render = (accent: string) => {
  style.textContent = css(accent);
  document.body.innerHTML = `<main>
  <h1>Visual regression</h1>
  <div class="card" data-testid="card"><p>Hello, Vitest.</p><div class="spinner"></div></div>
  <input class="caret" value="typed text" autofocus>
</main>`;
};

const failure = (run: Promise<unknown>) =>
  run.then(
    () => undefined,
    (e: Error) => e,
  );

const dirOf = (file: string) => file.slice(0, file.lastIndexOf('/') + 1);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('matchImage', () => {
  test('creates a baseline on first run and passes on the second', async () => {
    render('#3b82f6');
    const result = await matchImage();
    expect(['created', 'passed']).toContain(result.status);
    expect(await commands.smokeExists(result.imgPath)).toBe(true);
    expect(await commands.smokeExists(result.imgNewPath)).toBe(false);
  });

  test('numbers repeated screenshots and supports locators, elements and titles', async () => {
    render('#3b82f6');
    const card = page.getByTestId('card');
    const first = await matchImage(card);
    const second = await matchImage(card);
    const titled = await matchImage(card.element(), { title: 'card again' });
    expect(first.imgPath).toMatch(
      /matchImage numbers repeated screenshots and supports locators, elements and titles_#0\.png$/,
    );
    expect(second.imgPath).toMatch(/and titles_#1\.png$/);
    expect(titled.imgPath).toMatch(/card again_#0\.png$/);
  });

  test('fails on a real change and keeps actual and diff for review', async () => {
    render('#3b82f6');
    const card = page.getByTestId('card');
    const first = await matchImage(card, { title: 'changing card' });
    render('#ef4444');

    // `changing card_#1` would get a fresh baseline; compare against #0 explicitly
    const error = await failure(
      matchImage(card, {
        title: 'changing card',
        matchAgainstPath: first.imgPath,
      }),
    );

    expect(error).toBeInstanceOf(Error);
    expect(error?.message).toMatch(
      /\[changing card_#1\] \d+ pixels \(.*%\) differ; the limit is 0\.1%/,
    );
    expect(error?.message).toMatch(
      /Actual: __image_snapshots__\/changing card_#1\.actual\.png/,
    );
    // the failure left the review files behind
    const dir = dirOf(first.imgPath);
    const review = [
      `${dir}changing card_#1.actual.png`,
      `${dir}changing card_#1.diff.png`,
    ];
    for (const file of review)
      expect(await commands.smokeExists(file)).toBe(true);
    await commands.smokeRemove(review);
  });

  test('stores the page layout in the baseline and names a move and a change', async () => {
    const layoutPage = (banner: string) => {
      // `flow-root`: the screenshot is the box of `<body>`, and the margin of
      // its first child would otherwise move that box instead of the child
      style.textContent =
        'body { margin: 0; display: flow-root; font: 20px Arial; }';
      document.body.innerHTML = `${banner}
  <div id="card" style="margin:20px;padding:16px;width:300px;background:#dbeafe;border:2px solid #3b82f6">Order total</div>
  <p style="margin:20px">Shipping and returns</p>`;
    };
    layoutPage('');
    const first = await matchImage(undefined, { title: 'layout card' });
    const { current, layout } = await commands.smokeLayoutOf(first.imgPath);
    expect(current).toBe(true);
    expect(layout?.size.width).toBe(640);
    expect(layout?.env).toMatchObject({ browser: 'chromium' });

    layoutPage(
      '<div id="promo" style="height:40px;background:#fde68a;margin:0">Free shipping</div>',
    );
    const error = await failure(
      matchImage(undefined, {
        title: 'layout card',
        matchAgainstPath: first.imgPath,
      }),
    );
    expect(error?.message).toMatch(/moved down by 40 px/);
    expect(error?.message).toMatch(/added div#promo/);
    const dir = dirOf(first.imgPath);
    await commands.smokeRemove([
      `${dir}layout card_#1.actual.png`,
      `${dir}layout card_#1.diff.png`,
    ]);
  });

  test('writes a manifest per project that validates against the standard', async () => {
    render('#3b82f6');
    await matchImage();
    const { errors, manifest, specVersion, platform } =
      await commands.smokeManifest();
    expect(errors).toEqual([]);
    expect(manifest).toMatchObject({
      reportFormat: 'visual-regression-manifest',
      specVersion,
      tool: { name: '@pixsame/vitest-visual-regression-diff' },
      host: { os: { name: platform } },
      runner: { name: 'vitest' },
      target: { kind: 'browser', browser: { name: 'chromium' } },
    });
    const entry = manifest.entries.find((e) =>
      e.test?.titlePath.join(' ').endsWith('validates against the standard'),
    );
    expect(entry).toMatchObject({
      // every path is relative to the directory of the manifest file
      test: {
        filePath: '../smoke.test.ts',
        titlePath: [
          'matchImage',
          'writes a manifest per project that validates against the standard',
        ],
      },
      renderer: { backend: 'native', browser: 'chromium' },
      target: {
        browser: { name: 'chromium' },
        viewport: { width: 640, height: 400 },
      },
    });
    expect(entry?.hashes?.baseline).toMatch(/^[0-9a-f]{64}$/);
  });

  test('records masks by selector and nested screenshot options in the manifest', async () => {
    render('#3b82f6');
    const input = document.querySelector('input') as HTMLInputElement;
    await matchImage(undefined, {
      title: 'masked page',
      screenshotConfig: {
        mask: [page.getByTestId('card'), input],
        maskColor: '#ff00ff',
      },
    });
    const { errors, manifest } = await commands.smokeManifest();
    expect(errors).toEqual([]);
    const entry = manifest.entries.find((e) => e.name === 'masked page_#0');
    expect(entry?.extra?.pixsame).toMatchObject({
      options: {
        screenshotConfig: {
          mask: [
            { locator: expect.stringContaining('card') },
            { element: 'input.caret' },
          ],
          maskColor: '#ff00ff',
        },
      },
    });
  });

  test('shortens the file name of a very long title, counted in bytes', async () => {
    render('#3b82f6');
    const title = `长标题 ${'很长的截图名称 '.repeat(20)}`;
    const result = await matchImage(undefined, { title });
    expect(['created', 'passed']).toContain(result.status);
    const file = result.imgPath.slice(dirOf(result.imgPath).length);
    expect(file).toMatch(/^长标题 .*~[0-9a-f]{8}_#0\.png$/);
    // `<name>.actual.png` is what has to fit in 255 bytes
    const bytes = new TextEncoder().encode(
      file.replace(/\.png$/, '.actual.png'),
    );
    expect(bytes.length).toBeLessThanOrEqual(255);
    expect(bytes.length).toBeGreaterThan(250);
    expect(await commands.smokeExists(result.imgPath)).toBe(true);
  });
});
