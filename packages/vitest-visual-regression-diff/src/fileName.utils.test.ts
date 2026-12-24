import { describe, expect, it } from 'vitest';
import { fitFileName, MAX_NAME_BYTES } from './fileName.utils.js';

const bytes = (text: string) => Buffer.byteLength(text, 'utf8');

describe('fitFileName', () => {
  it('leaves a name that fits exactly as it is, up to the last byte', () => {
    expect(MAX_NAME_BYTES).toBe(244);
    expect(fitFileName('home renders', '_#0', 'home renders')).toBe(
      'home renders_#0',
    );
    const longest = 'a'.repeat(MAX_NAME_BYTES - 3);
    expect(fitFileName(longest, '_#0', longest)).toBe(`${longest}_#0`);
    // multi-byte: 80 characters of 3 bytes and the counter are 243 bytes
    const cjk = '测'.repeat(80);
    expect(fitFileName(cjk, '_#0', cjk)).toBe(`${cjk}_#0`);
  });

  it('shortens a longer name to 244 bytes: the start, a hash, the counter', () => {
    const title = 'a'.repeat(MAX_NAME_BYTES - 2);
    const name = fitFileName(title, '_#0', title);
    expect(name).toMatch(/^a+~[0-9a-f]{8}_#0$/);
    expect(bytes(name)).toBe(MAX_NAME_BYTES);
    expect(bytes(`${name}.actual.png`)).toBe(255);
    // the same title gives the same name on every run
    expect(fitFileName(title, '_#0', title)).toBe(name);
  });

  it('counts bytes, not characters, and never cuts a character in two', () => {
    const cjk = '测'.repeat(100); // 100 characters, 300 bytes
    const name = fitFileName(cjk, '_#12', cjk);
    expect(name.length).toBeLessThan(100);
    expect(bytes(name)).toBeLessThanOrEqual(MAX_NAME_BYTES);
    expect(bytes(name)).toBeGreaterThan(MAX_NAME_BYTES - 3);
    expect(name).toMatch(/^测+~[0-9a-f]{8}_#12$/);
    expect(Buffer.from(name, 'utf8').toString('utf8')).toBe(name);

    const emoji = '😀'.repeat(70); // 4 bytes and two UTF-16 units each
    const short = fitFileName(emoji, '_#0', emoji);
    expect(short).toMatch(/^(😀)+~[0-9a-f]{8}_#0$/u);
    expect(short).not.toContain('�');
    expect(bytes(short)).toBeLessThanOrEqual(MAX_NAME_BYTES);
    // NTFS counts UTF-16 units: never more of them than bytes
    expect(`${short}.actual.png`.length).toBeLessThanOrEqual(255);
  });

  it('keeps two long names with the same start apart', () => {
    const start = 'x'.repeat(300);
    const one = fitFileName(start, '_#0', `${start} one`);
    const two = fitFileName(start, '_#0', `${start} two`);
    expect(one).not.toBe(two);
    expect(one.slice(0, 200)).toBe(two.slice(0, 200));
  });

  it('keeps the counters of one long title apart', () => {
    const title = 'y'.repeat(300);
    const names = [0, 1, 10, 123].map((n) =>
      fitFileName(title, `_#${n}`, title),
    );
    expect(new Set(names).size).toBe(4);
    for (const name of names) expect(bytes(name)).toBe(MAX_NAME_BYTES);
  });
});

describe('the copy in the Playwright package', () => {
  it('is the same file, so both packages name files the same way', async () => {
    const fs = await import('node:fs');
    const here = new URL('./fileName.utils.ts', import.meta.url);
    const there = new URL(
      '../../playwright-visual-regression-diff/src/fileName.utils.ts',
      import.meta.url,
    );
    expect(fs.readFileSync(there, 'utf8')).toBe(fs.readFileSync(here, 'utf8'));
  });
});
