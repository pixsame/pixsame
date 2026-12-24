// Runs in the browser: no Node imports here.

const MAX_DEPTH = 8;

type LocatorLike = { selector: string; element: () => unknown };
type ElementLike = {
  nodeType: number;
  tagName: string;
  // the attributes, not `element.id`: a form control named `id` shadows that property
  getAttribute?: (name: string) => string | null;
};

const isLocator = (value: object): value is LocatorLike =>
  typeof (value as LocatorLike).selector === 'string' &&
  typeof (value as LocatorLike).element === 'function';

const isElement = (value: object): value is ElementLike =>
  (value as ElementLike).nodeType === 1 &&
  typeof (value as ElementLike).tagName === 'string';

/** `button#buy.primary.large`: enough to recognise the element in a manifest; not a unique selector. */
const describeElement = (element: ElementLike) => {
  const id = element.getAttribute?.('id');
  const classes = element.getAttribute?.('class')?.split(/\s+/) ?? [];
  return [
    element.tagName.toLowerCase(),
    id ? `#${id}` : '',
    ...classes.filter(Boolean).map((name) => `.${name}`),
  ].join('');
};

const isPlain = (value: object) => {
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

/**
 * What the manifest records of a value from the screenshot options. The
 * result is JSON and depends only on the value, so two runs of the same test
 * record the same thing:
 *
 * - strings, booleans, finite numbers and `null`: as they are;
 * - arrays and plain objects: the same, value by value (`undefined` is left
 *   out of an object and is `null` in an array, as in JSON);
 * - a locator of `vitest/browser`: `{ locator: '<its selector>' }`;
 * - a DOM element: `{ element: 'button#buy.primary' }` (tag, id, classes);
 * - anything else is named and not copied: `'[function]'`, `'[symbol]'`,
 *   `'[bigint]'`, `'[number NaN]'` and `'[number Infinity]'`, any other
 *   object by its class tag (`'[object Date]'`, `'[object Map]'`, and
 *   `'[object Object]'` for an instance of a class), `'[circular]'` for a
 *   value inside itself and `'[too deep]'` below 8 levels.
 *
 * Keys that are symbols are not enumerated, like in JSON.
 */
export const serialisable = (value: unknown, path: object[] = []): unknown => {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number')
    return Number.isFinite(value) ? value : `[number ${value}]`;
  if (typeof value !== 'object') return `[${typeof value}]`;
  if (isLocator(value)) return { locator: value.selector };
  if (isElement(value)) return { element: describeElement(value) };
  if (path.includes(value)) return '[circular]';
  if (path.length >= MAX_DEPTH) return '[too deep]';
  const inside = [...path, value];
  if (Array.isArray(value))
    return value.map((item) => serialisable(item, inside) ?? null);
  if (!isPlain(value)) return Object.prototype.toString.call(value);
  return Object.fromEntries(
    Object.entries(value)
      .map(([key, item]) => [key, serialisable(item, inside)] as const)
      .filter(([, item]) => item !== undefined),
  );
};
