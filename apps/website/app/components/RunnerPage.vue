<script setup lang="ts">
// One product page per runner. The body is the package README (sliced in nuxt.config.ts), so each plugin
// has one source of documentation. Cypress has translations next to its README as docs/README-<locale>.md
// in the plugin package; a locale without one falls back to English (noindex), an unreviewed one shows a notice.
import { README_LOCALES } from '~~/scripts/readme-locales.mjs';

const props = defineProps<{
  runner: 'cypress' | 'playwright' | 'vitest' | 'cli' | 'analysis';
}>();
const { t, locale } = useI18n();
const localePath = useLocalePath();
const isCypress = props.runner === 'cypress';
const npmPackage = {
  cypress: '@pixsame/cypress-plugin-visual-regression-diff',
  playwright: '@pixsame/playwright-visual-regression-diff',
  vitest: '@pixsame/vitest-visual-regression-diff',
  cli: 'pixsame',
  analysis: '@pixsame/analysis',
}[props.runner];
const installCommand = {
  cypress: `npm i -D ${npmPackage}`,
  playwright: `npm i -D ${npmPackage}`,
  vitest: `npm i -D ${npmPackage}`,
  cli: 'npx pixsame review',
  analysis: `npm i ${npmPackage}`,
}[props.runner];
const readmeCollection = {
  playwright: 'readmePlaywright',
  vitest: 'readmeVitest',
  cli: 'readmeCli',
  analysis: 'readmeAnalysis',
} as const;
useSeoMeta({
  title: () => t(`${props.runner}.title`),
  description: () => t(`${props.runner}.body`),
});

const { data: page } = await useAsyncData(
  () => `readme:${props.runner}:${locale.value}`,
  async () => {
    if (!isCypress) {
      const doc = await queryCollection(
        readmeCollection[props.runner as keyof typeof readmeCollection],
      ).first();
      return doc ? { ...doc, fallback: locale.value !== 'en' } : null;
    }
    const suffix = (README_LOCALES as Record<string, string>)[locale.value];
    const own = suffix
      ? await queryCollection('readme')
          .where('id', 'LIKE', `%/README-${suffix}.md`)
          .first()
      : null;
    const doc =
      own ??
      (await queryCollection('readme')
        .where('id', 'LIKE', '%/README.md')
        .first());
    return doc ? { ...doc, fallback: !own && locale.value !== 'en' } : null;
  },
  { watch: [locale] },
);
const toc = computed(
  () => page.value?.body?.toc?.links?.filter((l) => l.depth === 2) ?? [],
);
const editSource = computed(() =>
  isCypress
    ? {
        path: `packages/cypress-plugin-visual-regression-diff/docs/README-${(README_LOCALES as Record<string, string>)[locale.value]}.md`,
        create: !!page.value?.fallback,
      }
    : null,
);
useSeoMeta({
  robots: () => (page.value?.fallback ? 'noindex, follow' : undefined),
});
</script>

<template>
  <PageShell
    :crumbs="[
      { label: t('nav.product'), to: '/products' },
      { label: t(`${runner}.crumb`) },
    ]"
  >
    <p class="px-eyebrow">{{ t(`${runner}.eyebrow`) }}</p>
    <h1 class="mt-4 text-[clamp(2.2rem,4.6vw,2.9rem)] leading-[1.06]">
      {{ t(`${runner}.title`) }}
    </h1>
    <p class="mt-5 max-w-[60ch] text-[16.5px] leading-relaxed text-muted">
      {{ t(`${runner}.body`) }}
    </p>
    <div class="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
      <InstallCommand :command="installCommand" />
      <template v-if="isCypress">
        <PxButton
          variant="ghost"
          :to="localePath('/docs/getting-started/install')"
          >{{ t('cypress.docs') }} →</PxButton
        >
        <PxButton
          variant="ghost"
          :to="localePath('/products/cypress-plugin/changelog')"
          >{{ t('cypress.changelog') }} →</PxButton
        >
        <PxButton
          variant="ghost"
          :to="localePath('/docs/getting-started/migrate-from-frsource')"
          >{{ t('cypress.migrate') }} →</PxButton
        >
      </template>
      <PxButton
        variant="ghost"
        :to="`https://www.npmjs.com/package/${npmPackage}`"
        >{{ t('cypress.npm') }} ↗</PxButton
      >
    </div>

    <div
      class="mt-14 grid grid-cols-1 gap-x-12 gap-y-8 xl:grid-cols-[minmax(0,1fr)_200px]"
    >
      <article
        class="px-prose min-w-0 !max-w-[88ch]"
        :lang="page?.fallback ? 'en' : undefined"
      >
        <p
          v-if="page?.fallback"
          class="rounded-md border border-hairline bg-chip px-3 py-2 text-xs !text-faint"
        >
          {{ t('docs.fallback') }}
        </p>
        <p
          v-else-if="'reviewed' in (page ?? {}) && page?.reviewed === false"
          class="rounded-md border border-hairline bg-chip px-3 py-2 text-xs !text-faint"
        >
          {{ t('docs.draft') }}
        </p>
        <ContentRenderer v-if="page" :value="page" />
        <TranslationEditLink v-if="editSource" :source="editSource" />
      </article>
      <aside
        v-if="toc.length"
        class="hidden xl:sticky xl:top-20 xl:block xl:self-start"
        :aria-label="t('cypress.onThisPage')"
      >
        <p class="px-eyebrow !text-faint">{{ t('cypress.onThisPage') }}</p>
        <ul class="mt-4 space-y-2 text-sm">
          <li v-for="l in toc" :key="l.id">
            <a
              :href="`#${l.id}`"
              class="text-muted transition-colors hover:text-ink active:text-coral-text"
              >{{ l.text }}</a
            >
          </li>
        </ul>
      </aside>
    </div>
  </PageShell>
</template>
