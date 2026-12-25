import path from 'node:path';

export const toPosix = (p: string) =>
  path.sep === '/' ? p : p.split(path.sep).join('/');
