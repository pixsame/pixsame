import { describe, expect, it } from 'vitest';
import { serialisable } from './serialise.js';

const locator = (selector: string) => ({
  selector,
  element: () => undefined,
  click: async () => undefined,
});
const element = (tagName: string, id = '', classes: string[] = []) => ({
  nodeType: 1,
  tagName,
  // what a form with a control named `id` has in place of its id
  id: { nodeType: 1, tagName: 'INPUT' },
  getAttribute: (name: string) =>
    ({ id: id || null, class: classes.join('  ') || null })[name] ?? null,
  ownerDocument: {},
});

describe('serialisable', () => {
  it('keeps what JSON can hold, nested', () => {
    const config = {
      scale: 'css',
      omitBackground: true,
      quality: 0,
      timeout: null,
      clip: { x: 1, y: 2, width: 30.5, height: 40 },
      style: ['a', ['b', { c: 1 }]],
    };
    expect(serialisable(config)).toEqual(config);
    expect(JSON.parse(JSON.stringify(serialisable(config)))).toEqual(config);
  });

  it('records a locator by its selector and an element by tag, id and classes', () => {
    expect(
      serialisable({
        mask: [
          locator('internal:role=button[name="Buy"i]'),
          element('BUTTON', 'buy', ['primary', 'large']),
          element('DIV'),
        ],
        element: locator('internal:testid=[data-testid="card"s]'),
      }),
    ).toEqual({
      mask: [
        { locator: 'internal:role=button[name="Buy"i]' },
        { element: 'button#buy.primary.large' },
        { element: 'div' },
      ],
      element: { locator: 'internal:testid=[data-testid="card"s]' },
    });
  });

  it('names what it cannot copy and never drops it', () => {
    class Custom {
      value = 1;
    }
    expect(
      serialisable({
        fn: () => 1,
        symbol: Symbol('x'),
        big: 10n,
        nan: Number.NaN,
        infinite: -Infinity,
        date: new Date(0),
        pattern: /x/g,
        map: new Map([[1, 2]]),
        custom: new Custom(),
        list: [undefined, () => 1],
      }),
    ).toEqual({
      fn: '[function]',
      symbol: '[symbol]',
      big: '[bigint]',
      nan: '[number NaN]',
      infinite: '[number -Infinity]',
      date: '[object Date]',
      pattern: '[object RegExp]',
      map: '[object Map]',
      custom: '[object Object]',
      list: [null, '[function]'],
    });
  });

  it('leaves undefined out of an object, as JSON does', () => {
    expect(serialisable({ a: undefined, b: 1 })).toEqual({ b: 1 });
  });

  it('ends at a value inside itself and at 8 levels', () => {
    const loop: Record<string, unknown> = { name: 'loop' };
    loop.self = loop;
    loop.list = [loop];
    expect(serialisable(loop)).toEqual({
      name: 'loop',
      self: '[circular]',
      list: ['[circular]'],
    });
    // the same object twice, side by side, is not a loop
    const shared = { x: 1 };
    expect(serialisable({ a: shared, b: shared })).toEqual({
      a: { x: 1 },
      b: { x: 1 },
    });
    let deep: unknown = 'bottom';
    for (let i = 0; i < 10; i++) deep = { deep };
    expect(JSON.stringify(serialisable(deep))).toBe(
      `${'{"deep":'.repeat(8)}"[too deep]"${'}'.repeat(8)}`,
    );
  });

  it('gives the same result for the same value', () => {
    const config = {
      mask: [locator('a'), element('P', '', ['x'])],
      f: () => 1,
    };
    expect(JSON.stringify(serialisable(config))).toBe(
      JSON.stringify(serialisable(config)),
    );
  });
});
