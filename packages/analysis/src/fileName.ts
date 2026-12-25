import { createHash } from 'node:crypto';

/**
 * The longest file name every common file system takes: ext4 allows 255
 * bytes, NTFS and APFS 255 UTF-16 units. A name of 255 bytes of UTF-8 is
 * never more than 255 units, so the byte limit is safe on all three, and the
 * same title gets the same name on every system.
 */
const MAX_FILE_NAME_BYTES = 255;

/** The longest ending a screenshot name gets: the `.actual.png` of a failed comparison. */
const LONGEST_ENDING = '.actual.png';

/** How long `<title>_#<n>` may be so that every file of a comparison can be written: 244 bytes. */
export const MAX_NAME_BYTES =
  MAX_FILE_NAME_BYTES - Buffer.byteLength(LONGEST_ENDING);

const HASH_LENGTH = 8;

const byteLength = (text: string) => Buffer.byteLength(text, 'utf8');

/** The longest start of `text` that fits in `limit` bytes of UTF-8 without cutting a character in two. */
const startWithin = (text: string, limit: number) => {
  let start = '';
  let used = 0;
  // a string iterates by code point, so a surrogate pair stays whole
  for (const char of text) {
    used += byteLength(char);
    if (used > limit) break;
    start += char;
  }
  return start;
};

/**
 * `<readable><counter>`, the name of a screenshot file without its ending.
 * A name of up to 244 bytes is returned as it is. A longer one would make the
 * file system refuse `<name>.actual.png`, so its readable part is cut to the
 * bytes that fit and gets `~` and 8 hex digits of the SHA-256 of `source`:
 * `<start of readable>~<hash><counter>`, exactly 244 bytes or a few less when
 * the cut falls inside a multi-byte character. Two long names with the same
 * start differ in the hash. `source` is the title as the test gave it, before
 * anything was removed from it.
 */
export const fitFileName = (
  readable: string,
  counter: string,
  source: string,
) => {
  const name = `${readable}${counter}`;
  if (byteLength(name) <= MAX_NAME_BYTES) return name;
  const hash = createHash('sha256')
    .update(source)
    .digest('hex')
    .slice(0, HASH_LENGTH);
  const tail = `~${hash}${counter}`;
  return `${startWithin(readable, MAX_NAME_BYTES - byteLength(tail))}${tail}`;
};
