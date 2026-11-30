import { typescript, typescriptOverrides } from '@frsource/eslint-config';
import withNuxt from './.nuxt/eslint.config.mjs';

// Also used, unchanged, by packages/ui-layer (see its eslint.config.mjs): ESLint picks the nearest
// config file for each linted file, so `pnpm lint` here covers both directories.
export default withNuxt()
  .prepend(...typescript, {
    ignores: ['.output', '.nuxt', '.data', 'test-results', 'playwright-report'],
  })
  .append(...typescriptOverrides, {
    rules: {
      // single-word page/component names are fine here (index, error, ProsePre)
      'vue/multi-word-component-names': 'off',
      'vue/require-default-prop': 'off',
      // Nuxt Content / i18n render raw HTML on purpose in none of our templates
      'vue/no-v-html': 'error',
      // match Prettier, which writes <br /> and <input />
      'vue/html-self-closing': [
        'warn',
        { html: { void: 'always', normal: 'any', component: 'always' } },
      ],
    },
  })
  // @frsource/eslint-config pins typescript-eslint exactly while @nuxt/eslint takes a range, so
  // the two can resolve to different versions and ESLint then refuses to load two instances of
  // the plugin. Every config uses the first instance found (the one from @frsource/eslint-config).
  .onResolved((configs) => {
    const name = '@typescript-eslint';
    const plugin = configs.find((config) => config.plugins?.[name])?.plugins[
      name
    ];
    for (const config of configs) {
      if (config.plugins?.[name]) config.plugins[name] = plugin;
    }
  });
