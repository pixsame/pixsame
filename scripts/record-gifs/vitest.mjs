// Vitest package GIF: failing run, `pixsame review`, then the real review page.
import { spawn } from 'child_process';
import path from 'path';
import { Recorder, run, assertClean } from './kit.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const demo = path.join(root, 'packages/vitest-visual-regression-diff/demo');
const cli = path.join(root, 'packages/cli/dist/bin.js');
const vitest = path.join(root, 'packages/vitest-visual-regression-diff/node_modules/.bin/vitest');
const out = process.argv[2] ?? path.join(root, 'packages/vitest-visual-regression-diff/docs/hero.gif');

run('rm', ['-rf', '__image_snapshots__', 'test-results'], { cwd: demo });
run(vitest, ['run', '-c', 'vitest.config.ts'], { cwd: demo, env: { DEMO_STATE: 'v1' } });
const failed = run(vitest, ['run', '-c', 'vitest.config.ts'], { cwd: demo, env: { DEMO_STATE: 'v2' } });

// the failure and the summary; no root path, stack frames or timings
const keep = [];
let stage = 'head';
for (const line of failed.out.split('\n')) {
  const plain = line.replace(/\x1b\[[0-9;]*m/g, '');
  if (/^\s*RUN\s/.test(plain)) { continue; }
  if (stage === 'head' && /Review and replace baselines/.test(plain)) { keep.push(line); stage = 'between'; continue; }
  if (stage === 'between') {
    if (/Test Files|^\s+Tests\s/.test(plain)) { keep.push('', line); stage = 'tail'; }
    continue;
  }
  if (stage === 'tail') {
    if (/^\s+Tests\s/.test(plain)) { keep.push(line); }
    continue;
  }
  if (stage === 'head') { keep.push(line); }
}
const text = keep.filter((l) => !/Start at|Duration/.test(l.replace(/\x1b\[[0-9;]*m/g, ''))).join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
assertClean(text);

const review = spawn('node', [cli, 'review', '--no-open', '--port', '4571'], { cwd: demo, env: { ...process.env, FORCE_COLOR: '1' } });
let reviewOut = '';
review.stdout.on('data', (d) => { reviewOut += d; });
await new Promise((r) => setTimeout(r, 2500));
const url = reviewOut.replace(/\x1b\[[0-9;]*m/g, '').match(/http:\/\/127\.0\.0\.1:\d+\/[^\s/]+\//)?.[0];
if (!url) { review.kill(); throw new Error('no review url: ' + reviewOut); }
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
  await rec.type('npx vitest run');
  await rec.print(text, { perFrame: 3, ms: 170, hold: 3200 });

  // 2. review it
  await rec.terminal();
  await p.addStyleTag({ content: STYLE });
  await rec.caption('2 · Review the change in the browser');
  await rec.type('npx pixsame review');
  await rec.print(reviewText, { perFrame: 2, ms: 200, hold: 900 });
  await p.goto(url);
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
  const green = run(vitest, ['run', '-c', 'vitest.config.ts'], { cwd: demo, env: { DEMO_STATE: 'v2' } });
  const greenText = green.out.split('\n').filter((l) => { const t = l.replace(/\x1b\[[0-9;]*m/g, ''); return /✓|Test Files|^\s+Tests\s/.test(t) && !/Start at|Duration|RUN/.test(t); }).join('\n').replace(/\n{3,}/g, '\n\n');
  assertClean(greenText);
  await rec.terminal();
  await p.addStyleTag({ content: STYLE });
  await rec.caption('3 · Run the tests again: green');
  await rec.type('npx vitest run');
  await rec.print(greenText, { perFrame: 3, ms: 200, hold: 3000 });
  rec.encode(out, { colors: 96 });
} finally {
  await rec.close();
  review.kill();
}
