// The module the `visualRegression()` plugin serves to the browser (see `runtimeModuleSource`).
declare module 'virtual:pixsame/vitest-runtime' {
  import type { snapshotLayout as snapshot } from '@pixsame/analysis';
  import type { MatchImageOptions } from './types.js';

  export const globalOptions: Pick<
    MatchImageOptions,
    'screenshotConfig' | 'deterministicRendering' | 'analysis'
  >;
  export const snapshotLayout: typeof snapshot;
}
