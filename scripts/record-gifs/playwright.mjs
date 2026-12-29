// Playwright package GIF: failing run in the terminal, then the HTML report's image diff.
import { spawn } from 'child_process';
import path from 'path';
import { Recorder, run, assertClean } from './kit.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const demo = path.join(root, 'packages/playwright-visual-regression-diff/demo');
const out = process.argv[2] ?? path.join(root, 'packages/playwright-visual-regression-diff/docs/hero.gif');

run('rm', ['-rf', '__image_snapshots__', 'report', 'test-results'], { cwd: demo });
run('npx', ['playwright', 'test', '-c', 'playwright.config.ts'], { cwd: demo, env: { DEMO_STATE: 'v1' } });
const failed = run('npx', ['playwright', 'test', '-c', 'playwright.config.ts'], { cwd: demo, env: { DEMO_STATE: 'v2' } });

// keep what a reader needs: the error, what changed, how to review; drop stack traces and file paths
const lines = failed.out.split('\n');
const keep = [];
let skipping = false;
for (const line of lines) {
  const plain = line.replace(/\x1b\[[0-9;]*m/g, '');
  if (/^\s+at \.\.\/src\//.test(plain)) { skipping = true; }
  if (/attachment #6/.test(plain)) { skipping = false; }
  if (/Error Context/.test(plain)) { continue; }
  if (!skipping) { keep.push(line); }
}
const text = keep.join('\n').replace(/\n{3,}/g, '\n\n');
const plainOf = (l) => l.replace(/\x1b\[[0-9;]*m/g, '');
const tl = text.split('\n');
const endAt = tl.findIndex((l) => /^\s*npx pixsame review\s*$/.test(plainOf(l)));
const shown = tl.slice(0, endAt + 1).join('\n');
assertClean(shown);

const cli = path.join(root, 'packages/cli/dist/bin.js');
const review = spawn('node', [cli, 'review', '--no-open', '--port', '4572'], { cwd: demo, env: { ...process.env, FORCE_COLOR: '1' } });
let reviewOut = '';
review.stdout.on('data', (d) => { reviewOut += d; });
await new Promise((r) => setTimeout(r, 2500));
const reviewUrl = reviewOut.replace(/\x1b\[[0-9;]*m/g, '').match(/http:\/\/127\.0\.0\.1:\d+\/[^\s/]+\//)?.[0];
if (!reviewUrl) { review.kill(); throw new Error('no review url: ' + reviewOut); }
const reviewText = reviewOut.split('\n').filter((l) => !/Press Ctrl-C/.test(l)).join('\n');
assertClean(reviewText);



const rec = new Recorder({ height: 820 });
await rec.open();
const STYLE = '.win{height:calc(100% - 38px - 56px)!important} pre{font-size:18px!important}';
const BTN = (name) => rec.page.locator('button', { hasText: new RegExp('^' + name + '$') });
try {
  const p = rec.page;

  // 1. the failing test
  await rec.terminal();
  await p.addStyleTag({ content: STYLE });
  await rec.caption('1 · A visual test fails, and says what changed');
  await rec.frame(600);
  await rec.type('npx playwright test');
  await rec.print(shown, { perFrame: 3, ms: 170, hold: 3200 });

  // 2. review it
  await rec.terminal();
  await p.addStyleTag({ content: STYLE });
  await rec.caption('2 · Review the change in the browser');
  await rec.type('npx pixsame review');
  await rec.print(reviewText, { perFrame: 2, ms: 200, hold: 900 });
  await p.goto(reviewUrl);
  await p.waitForTimeout(600);
  await rec.pointer();
  await rec.caption('Every change is numbered on the image');
  await rec.frame(3400);
  await rec.glide(BTN('Diff'));
  await BTN('Diff').click();
  await rec.caption('The diff view marks the changed pixels');
  await p.waitForTimeout(300);
  await rec.frame(2600);
  await rec.glide(BTN('Slider'));
  await BTN('Slider').click();
  await rec.caption('Drag the slider to compare baseline and actual');
  await p.waitForTimeout(300);
  await rec.frame(900);
  const range = p.locator('input[type=range]').first();
  const rb = await range.boundingBox();
  if (rb) {
    await rec.glide(range, { offset: { x: 0.5, y: 0.5 } });
    await p.mouse.down();
    for (const f of [0.35, 0.2, 0.1, 0.3, 0.55, 0.8, 0.9, 0.6, 0.5]) {
      await p.mouse.move(rb.x + rb.width * f, rb.y + rb.height / 2, { steps: 3 });
      await rec.frame(330);
    }
    await p.mouse.up();
  }
  await rec.frame(800);
  await rec.caption('Intended change? Replace the baseline');
  await rec.glide(BTN('Replace baseline'), { frames: 7 });
  await rec.frame(700);
  await BTN('Replace baseline').click();
  await rec.caption('The new baseline is saved');
  await p.waitForTimeout(600);
  await rec.frame(2800);

  // 3. green again
  const green = run('npx', ['playwright', 'test', '-c', 'playwright.config.ts'], { cwd: demo, env: { DEMO_STATE: 'v2' } });
  const greenText = green.out.split('\n').filter((l) => /Running|passed|✓|✔|^\s*$/.test(l.replace(/\x1b\[[0-9;]*m/g, ''))).join('\n').replace(/\n{3,}/g, '\n\n').replace(/\n+$/, '');
  assertClean(greenText);
  await rec.terminal();
  await p.addStyleTag({ content: STYLE });
  await rec.caption('3 · Run the tests again: green');
  await rec.type('npx playwright test');
  await rec.print(greenText, { perFrame: 3, ms: 200, hold: 3000 });
  rec.encode(out, { colors: 96 });
} finally {
  await rec.close();
  review.kill();
}
