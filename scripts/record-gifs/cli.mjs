// CLI GIF: `pixsame snap` before and after an edit, with --only flagging what else changed.
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { Recorder, run, assertClean } from './kit.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const cli = path.join(root, 'packages/cli/dist/bin.js');
const out = process.argv[2] ?? path.join(root, 'packages/cli/docs/hero.gif');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pixsame-snapdemo-'));
const PORT = process.env.SNAP_PORT || '3001';

fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(path.join(work, 'cart'), { recursive: true });
fs.writeFileSync(path.join(work, 'cart', 'index.html'), `<!doctype html>
<html><head><title>Cart</title><style>
  body { margin: 0; font: 18px/1.5 system-ui, sans-serif; background: #f6f7f9; color: #1c2530; }
  main { max-width: 560px; margin: 0 auto; padding: 28px 24px; }
  h1 { margin: 0 0 16px; font-size: 28px; }
  ul { list-style: none; padding: 0; margin: 0 0 12px; }
  li { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid #d9dee5; }
  .total { font-weight: 600; margin: 8px 0 18px; }
  .checkout { font: inherit; font-weight: 600; color: #fff; background: #0b6e8a; border: 0; padding: 12px 20px; border-radius: 10px; }
</style></head><body><main>
  <h1>Cart</h1>
  <ul><li><span>Notebook</span><span>12.50</span></li><li><span>Pen</span><span>12.49</span></li></ul>
  <p class="total">Total: 24.99</p>
  <button class="checkout">Checkout</button>
</main></body></html>
`);
for (const args of [['init', '-q'], ['config', 'user.email', 'demo@example.com'], ['config', 'user.name', 'demo'], ['add', '.'], ['commit', '-q', '-m', 'cart page']]) {
  run('git', args, { cwd: work });
}
const server = spawn('python3', ['-m', 'http.server', PORT, '--directory', work], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));

const url = `http://localhost:${PORT}/cart`;
const first = run('node', [cli, 'snap', url], { cwd: work });
const edit = `perl -pi -e 's/Cart/Basket/g; s/border-radius: 10px/border-radius: 4px/' cart/index.html`;
run('sh', ['-c', edit], { cwd: work });
const second = run('node', [cli, 'snap', url, '--only', '.checkout'], { cwd: work });
console.log(first.out, '\n----\n', second.out, second.code);
assertClean(first.out);
assertClean(second.out);

const rec = new Recorder({ height: 330 });
await rec.open();
try {
  await rec.terminal();
  await rec.type(`npx pixsame snap ${url}`);
  await rec.print(first.out, { perFrame: 2, ms: 180, hold: 1800 });
  await rec.type(`perl -pi -e 's/Cart/Basket/g; s/border-radius: 10px/border-radius: 4px/' cart/index.html`, { perFrame: 6 });
  await rec.frame(500);
  await rec.type(`npx pixsame snap ${url} --only '.checkout'`);
  await rec.print(second.out, { perFrame: 2, ms: 220, hold: 1200 });
  await rec.type('echo $?');
  await rec.print(String(second.code), { perFrame: 1, ms: 200, hold: 2800 });
  rec.encode(out);
} finally {
  await rec.close();
  server.kill();
}
