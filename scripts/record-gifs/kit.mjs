// Small kit to turn real tool output and real browser pages into GIFs.
import { chromium } from 'playwright';
import { execFileSync, spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

export const W = 1000;
export const H = 620;

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ANSI = { 30: '#6b7785', 31: '#ff6b6b', 32: '#5fd38d', 33: '#e6c35c', 34: '#6cb2ff', 35: '#d291ff', 36: '#5ccfe6', 37: '#d7dde3', 90: '#7d8a99', 91: '#ff8585', 92: '#7be3a6', 93: '#f0d27a', 94: '#8cc4ff', 96: '#7ae0f2' };

/** Convert text with ANSI colour codes to HTML spans. */
export function ansiToHtml(text) {
  let out = '';
  let open = false;
  let state = { color: null, bold: false, dim: false };
  const apply = () => {
    if (open) { out += '</span>'; open = false; }
    const style = [];
    if (state.color) { style.push(`color:${state.color}`); }
    if (state.bold) { style.push('font-weight:600'); }
    if (state.dim) { style.push('opacity:.65'); }
    if (style.length) { out += `<span style="${style.join(';')}">`; open = true; }
  };
  const re = /\x1b\[([0-9;]*)m/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    out += esc(text.slice(last, m.index));
    last = re.lastIndex;
    for (const code of (m[1] || '0').split(';').map(Number)) {
      if (code === 0) { state = { color: null, bold: false, dim: false }; }
      else if (code === 1) { state.bold = true; }
      else if (code === 2) { state.dim = true; }
      else if (code === 22) { state.bold = false; state.dim = false; }
      else if (code === 39) { state.color = null; }
      else if (ANSI[code]) { state.color = ANSI[code]; }
    }
    apply();
  }
  out += esc(text.slice(last));
  if (open) { out += '</span>'; }
  return out;
}

const TERM_HTML = `<!doctype html><html><head><style>
  html,body{margin:0;height:100%;background:#0b0f13}
  .win{margin:18px;border-radius:10px;background:#11161c;border:1px solid #232c36;height:calc(100% - 38px);overflow:hidden;display:flex;flex-direction:column}
  .bar{height:34px;display:flex;align-items:center;gap:8px;padding:0 14px;background:#171d25;border-bottom:1px solid #232c36;color:#8a97a6;font:13px system-ui,sans-serif}
  .dot{width:12px;height:12px;border-radius:50%;background:#3a4452}
  pre{margin:0;padding:16px 20px;font:15px/1.5 "SF Mono",Menlo,Consolas,monospace;color:#d7dde3;white-space:pre-wrap;word-break:break-word;flex:1;overflow:hidden}
  .p{color:#5fd38d}.c{display:inline-block;width:9px;height:17px;background:#d7dde3;vertical-align:-3px}
</style></head><body><div class="win"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span style="margin-left:10px">terminal</span></div><pre id="t"></pre></div></body></html>`;

export class Recorder {
  constructor({ height = H } = {}) { this.frames = []; this.browser = null; this.page = null; this.height = height; }

  async open() {
    this.browser = await chromium.launch();
    this.page = await this.browser.newPage({ viewport: { width: W, height: this.height } });
  }

  async close() { await this.browser.close(); }

  async frame(ms) {
    this.frames.push({ buf: await this.page.screenshot(), ms });
  }

  // ---- terminal scene ----
  async terminal() {
    await this.page.setContent(TERM_HTML);
    this.html = '';
    await this.draw(false);
  }

  async draw(cursor = true) {
    await this.page.evaluate(([h, c]) => {
      const t = document.getElementById('t');
      t.innerHTML = h + (c ? '<span class="c"></span>' : '');
      t.scrollTop = t.scrollHeight;
    }, [this.html, cursor]);
  }

  /** Type a command after a prompt, a few characters per frame. */
  async type(cmd, { perFrame = 4, ms = 70 } = {}) {
    const base = this.html + '<span class="p">$</span> ';
    for (let i = perFrame; i < cmd.length + perFrame; i += perFrame) {
      this.html = base + esc(cmd.slice(0, Math.min(i, cmd.length)));
      await this.draw();
      await this.frame(ms);
    }
    this.html = base + esc(cmd) + '\n';
    await this.draw(false);
    await this.frame(260);
  }

  /** Print output (ANSI allowed) a few lines per frame. */
  async print(text, { perFrame = 3, ms = 130, hold = 700 } = {}) {
    const lines = text.replace(/\n$/, '').split('\n');
    for (let i = 0; i < lines.length; i += perFrame) {
      this.html += lines.slice(i, i + perFrame).map(ansiToHtml).join('\n') + '\n';
      await this.draw(false);
      await this.frame(ms);
    }
    await this.draw(true);
    await this.frame(hold);
  }

  /** A fixed caption bar at the bottom of the current page. */
  async caption(text) {
    await this.page.evaluate((t) => {
      let el = document.getElementById('__cap');
      if (!el) {
        el = document.createElement('div');
        el.id = '__cap';
        el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:56px;background:#0b0f13;color:#fff;font:600 21px/56px system-ui,sans-serif;text-align:center;z-index:2147483647';
        document.documentElement.appendChild(el);
      }
      el.textContent = t;
    }, text);
  }

  /** A visible mouse pointer that follows the real (synthetic) mouse. */
  async pointer() {
    await this.page.evaluate(() => {
      if (document.getElementById('__ptr')) { return; }
      const el = document.createElement('div');
      el.id = '__ptr';
      el.style.cssText = 'position:fixed;left:-40px;top:-40px;z-index:2147483646;pointer-events:none;width:26px;height:26px;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.55))';
      el.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2 L4 19 L8.5 15 L11.5 21.5 L14.2 20.3 L11.2 14.2 L17 14 Z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      document.documentElement.appendChild(el);
      document.addEventListener('mousemove', (e) => { el.style.left = e.clientX - 4 + 'px'; el.style.top = e.clientY - 2 + 'px'; }, true);
      document.addEventListener('mousedown', (e) => {
        const r = document.createElement('div');
        r.style.cssText = `position:fixed;left:${e.clientX - 23}px;top:${e.clientY - 23}px;width:46px;height:46px;border-radius:50%;background:rgba(255,196,0,.45);border:2px solid rgba(255,150,0,.95);pointer-events:none;z-index:2147483645;transition:transform .5s ease-out,opacity .5s ease-out`;
        document.documentElement.appendChild(r);
        requestAnimationFrame(() => { r.style.transform = 'scale(1.6)'; r.style.opacity = '0'; });
        setTimeout(() => r.remove(), 600);
      }, true);
    });
  }

  /** Glide the pointer to the centre of an element, capturing a few frames on the way. */
  async glide(locator, { frames = 5, ms = 60, offset = { x: 0.5, y: 0.5 } } = {}) {
    const box = await locator.boundingBox();
    if (!box) { throw new Error('element not visible'); }
    const tx = box.x + box.width * offset.x;
    const ty = box.y + box.height * offset.y;
    const from = this.pos ?? { x: 500, y: 700 };
    for (let i = 1; i <= frames; i++) {
      const e = i / frames;
      const s = e * e * (3 - 2 * e);
      this.pos = { x: from.x + (tx - from.x) * s, y: from.y + (ty - from.y) * s };
      await this.page.mouse.move(this.pos.x, this.pos.y);
      await this.frame(ms);
    }
  }

  async clearTerminal() { this.html = ''; await this.draw(false); }

  // ---- encode ----
  encode(outFile, { width = 900, colors = 128 } = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gifkit-'));
    const list = [];
    this.frames.forEach((f, i) => {
      const file = path.join(dir, `f${String(i).padStart(4, '0')}.png`);
      fs.writeFileSync(file, f.buf);
      list.push(`file '${file}'`, `duration ${(f.ms / 1000).toFixed(3)}`);
    });
    const last = path.join(dir, `f${String(this.frames.length - 1).padStart(4, '0')}.png`);
    list.push(`file '${last}'`);
    fs.writeFileSync(path.join(dir, 'list.txt'), list.join('\n'));
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf',
      `scale=${width}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=${colors}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
      '-loop', '0', outFile]);
    const kb = Math.round(fs.statSync(outFile).size / 1024);
    console.log(`${outFile}: ${this.frames.length} frames, ${kb} KB`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Run a command with colour forced on and return stdout+stderr. */
export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '1', ...(opts.env || {}) }, cwd: opts.cwd });
  return { out: (r.stdout || '') + (r.stderr || ''), code: r.status };
}

/** Fail loudly when a path from this machine would end up in a GIF. */
export function assertClean(text) {
  const plain = text.replace(/\x1b\[[0-9;]*m/g, '');
  for (const bad of [os.homedir(), '/private/tmp', '/tmp/', 'jakub', 'scratchpad', 'wt-gifs']) {
    if (plain.toLowerCase().includes(bad.toLowerCase())) { throw new Error(`text contains "${bad}":\n${plain}`); }
  }
}
