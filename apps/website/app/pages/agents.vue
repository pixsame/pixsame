<script setup lang="ts">
const { t } = useI18n();
useSeoMeta({
  title: () => t('agents.seoTitle'),
  description: () => t('agents.seoDescription'),
});

const repo = 'https://github.com/pixsame/pixsame/blob/main';
const stats = ['claude', 'gemini', 'cost', 'invented'] as const;

// Changes each model did not find, from benchmark/README.md and benchmark/diffspot/README.md.
const sets = [
  {
    key: 'ours',
    rows: [
      { model: 'Claude Sonnet 5.5', screenshots: 18, pixsame: 3 },
      { model: 'Gemini 4 Carbon', screenshots: 24, pixsame: 0 },
    ],
  },
  {
    key: 'diffspot',
    rows: [
      { model: 'Claude Sonnet 5.5', screenshots: 28, pixsame: 15 },
      { model: 'Gemini 4 Carbon', screenshots: 34, pixsame: 12 },
    ],
  },
] as const;
const longest = 34;
const width = (missed: number) => `${Math.max((missed / longest) * 100, 0.6)}%`;

const blind = ['lineHeight', 'letterSpacing', 'padding', 'invented'] as const;
const steps = [
  { key: 'before', command: 'npx pixsame snap http://localhost:3000/cart' },
  { key: 'after', command: 'npx pixsame snap http://localhost:3000/cart' },
  {
    key: 'only',
    command:
      "npx pixsame snap http://localhost:3000/cart --only '.checkout-button'",
  },
] as const;
const facts = ['noTest', 'chrome', 'git', 'flicker', 'skills', 'free'] as const;
</script>

<template>
  <div>
    <section
      class="px-container grid grid-cols-1 items-center gap-12 pt-8 pb-10 md:pt-14 md:pb-16 lg:grid-cols-12 lg:pt-[74px]"
    >
      <div class="min-w-0 lg:col-span-6">
        <p class="px-eyebrow">{{ t('agents.eyebrow') }}</p>
        <h1 class="mt-6 text-[clamp(2.3rem,5.2vw,3.7rem)] leading-[1.05]">
          {{ t('agents.title') }}
        </h1>
        <p class="mt-5 text-lg leading-[1.25] tracking-[-0.005em] md:text-2xl">
          {{ t('agents.tagline') }}
        </p>
        <p
          class="mt-4 max-w-[560px] text-sm leading-[1.6] text-muted md:text-[16.5px]"
        >
          {{ t('agents.body') }}
        </p>
        <div class="mt-8 flex flex-wrap items-center gap-6">
          <InstallCommand command="npx pixsame init --hook" />
          <PxButton variant="ghost" to="#benchmark"
            >{{ t('agents.benchmarkCta') }} →</PxButton
          >
        </div>
      </div>
      <div class="min-w-0 lg:col-span-6">
        <AgentSnapCard />
      </div>
    </section>

    <section
      class="px-container pb-8 md:pb-16"
      :aria-label="t('agents.stats.label')"
    >
      <dl class="grid gap-2.5 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
        <div
          v-for="s in stats"
          :key="s"
          class="px-glass flex flex-col-reverse justify-end !rounded-lg p-5"
          :class="s === 'claude' && '!border-coral/35 !bg-coral/15'"
        >
          <dt class="mt-3 text-sm leading-relaxed text-muted">
            {{ t(`agents.stats.${s}.label`) }}
          </dt>
          <dd
            class="text-[2.6rem] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap"
          >
            {{ t(`agents.stats.${s}.value`) }}
          </dd>
        </div>
      </dl>
    </section>

    <section
      id="benchmark"
      class="px-container scroll-mt-24 border-t border-hairline py-12 md:py-20"
      aria-labelledby="bench-title"
    >
      <div class="grid gap-10 lg:grid-cols-12">
        <div class="lg:col-span-4">
          <p class="px-eyebrow">{{ t('agents.bench.eyebrow') }}</p>
          <h2
            id="bench-title"
            class="mt-3 text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
          >
            {{ t('agents.bench.title') }}
          </h2>
          <p class="mt-4 text-sm leading-relaxed text-muted md:text-base">
            {{ t('agents.bench.body') }}
          </p>
          <p class="mt-6">
            <PxButton variant="ghost" :to="`${repo}/benchmark/README.md`"
              >{{ t('agents.bench.link') }} →</PxButton
            >
          </p>
        </div>

        <div class="lg:col-span-8">
          <p
            class="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] tracking-[0.1em] text-muted uppercase"
          >
            <span class="inline-flex items-center gap-2"
              ><span
                class="size-2.5 rounded-sm bg-ink/45"
                aria-hidden="true"
              />{{ t('agents.bench.screenshots') }}</span
            >
            <span class="inline-flex items-center gap-2"
              ><span
                class="size-2.5 rounded-sm bg-coral"
                aria-hidden="true"
              />{{ t('agents.bench.pixsame') }}</span
            >
          </p>
          <div class="mt-5 grid gap-4 md:grid-cols-2">
            <div
              v-for="set in sets"
              :key="set.key"
              class="px-glass !rounded-lg p-5 md:p-6"
            >
              <h3 class="!font-sans text-[17px] font-semibold">
                {{ t(`agents.bench.${set.key}.title`) }}
              </h3>
              <p class="mt-1 text-[13px] leading-snug text-muted">
                {{ t(`agents.bench.${set.key}.body`) }}
              </p>
              <dl class="mt-6 space-y-6">
                <div v-for="row in set.rows" :key="row.model">
                  <dt class="text-sm font-semibold">{{ row.model }}</dt>
                  <dd class="mt-2.5 space-y-2">
                    <p class="flex items-center gap-3">
                      <span class="sr-only"
                        >{{ t('agents.bench.screenshots') }}:</span
                      >
                      <span class="min-w-0 flex-1" aria-hidden="true"
                        ><span
                          class="block h-3 rounded-sm bg-ink/45"
                          :style="{ width: width(row.screenshots) }"
                      /></span>
                      <span
                        class="w-[116px] shrink-0 text-right whitespace-nowrap font-mono text-[12px] text-muted"
                        >{{
                          t('agents.bench.missed', { count: row.screenshots })
                        }}</span
                      >
                    </p>
                    <p class="flex items-center gap-3">
                      <span class="sr-only"
                        >{{ t('agents.bench.pixsame') }}:</span
                      >
                      <span class="min-w-0 flex-1" aria-hidden="true"
                        ><span
                          class="block h-3 rounded-sm bg-coral"
                          :style="{ width: width(row.pixsame) }"
                      /></span>
                      <span
                        class="w-[116px] shrink-0 text-right whitespace-nowrap font-mono text-[12px] font-semibold text-coral-text"
                        >{{
                          t('agents.bench.missed', { count: row.pixsame })
                        }}</span
                      >
                    </p>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          <ul class="mt-5 space-y-1.5 text-[12.5px] leading-relaxed text-faint">
            <li v-for="n in 3" :key="n">{{ t(`agents.bench.note${n}`) }}</li>
          </ul>
        </div>
      </div>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="blind-title"
    >
      <p class="px-eyebrow">{{ t('agents.blind.eyebrow') }}</p>
      <h2
        id="blind-title"
        class="mt-3 max-w-[26ch] text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('agents.blind.title') }}
      </h2>
      <p
        class="mt-4 max-w-[62ch] text-sm leading-relaxed text-muted md:text-base"
      >
        {{ t('agents.blind.body') }}
      </p>
      <ul class="mt-8 grid gap-2.5 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
        <li v-for="b in blind" :key="b" class="px-glass !rounded-lg p-5">
          <h3 class="!font-sans text-[17px] font-semibold">
            {{ t(`agents.blind.${b}.title`) }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ t(`agents.blind.${b}.body`) }}
          </p>
        </li>
      </ul>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="loop-title"
    >
      <p class="px-eyebrow">{{ t('agents.loop.eyebrow') }}</p>
      <h2
        id="loop-title"
        class="mt-3 text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('agents.loop.title') }}
      </h2>
      <ol class="mt-8 grid grid-cols-1 gap-2.5 md:gap-4 lg:grid-cols-3">
        <li
          v-for="(step, i) in steps"
          :key="step.key"
          class="px-glass flex min-w-0 flex-col !rounded-lg p-5"
        >
          <span class="font-mono text-xs text-coral-text" aria-hidden="true"
            >0{{ i + 1 }}</span
          >
          <h3 class="mt-3 !font-sans text-[17px] font-semibold">
            {{ t(`agents.loop.${step.key}.title`) }}
          </h3>
          <p class="mt-2 flex-1 text-sm leading-relaxed text-muted">
            {{ t(`agents.loop.${step.key}.body`) }}
          </p>
          <p
            class="mt-4 rounded-md bg-chip px-3 py-2 font-mono text-[11.5px] leading-relaxed break-words"
          >
            <span class="text-faint" aria-hidden="true">$ </span
            >{{ step.command }}
          </p>
        </li>
      </ol>
      <div
        class="px-glass mt-2.5 grid grid-cols-1 items-center gap-5 !rounded-lg !border-coral/35 !bg-coral/15 p-5 md:mt-4 md:p-6 lg:grid-cols-12"
      >
        <div class="min-w-0 lg:col-span-8">
          <h3 class="!font-sans text-[17px] font-semibold">
            {{ t('agents.loop.hook.title') }}
          </h3>
          <p class="mt-2 max-w-[70ch] text-sm leading-relaxed text-muted">
            {{ t('agents.loop.hook.body') }}
          </p>
        </div>
        <p
          class="rounded-md bg-chip px-3 py-2 font-mono text-[11.5px] leading-relaxed break-words lg:col-span-4"
        >
          <span class="text-faint" aria-hidden="true">$ </span>npx pixsame init
          --hook
        </p>
      </div>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="facts-title"
    >
      <p class="px-eyebrow">{{ t('agents.facts.eyebrow') }}</p>
      <h2
        id="facts-title"
        class="mt-3 text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('agents.facts.title') }}
      </h2>
      <ul class="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="f in facts" :key="f" class="border-t border-hairline pt-4">
          <h3 class="!font-sans text-[16px] font-semibold">
            {{ t(`agents.facts.${f}.title`) }}
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-muted">
            {{ t(`agents.facts.${f}.body`) }}
          </p>
        </li>
      </ul>
    </section>

    <section class="px-container pb-24" aria-labelledby="cta-title">
      <div class="px-glass p-6 text-center md:p-12">
        <h2
          id="cta-title"
          class="text-[clamp(1.8rem,3.6vw,2.5rem)] leading-[1.1]"
        >
          {{ t('agents.cta.title') }}
        </h2>
        <p
          class="mx-auto mt-4 max-w-[56ch] text-sm leading-relaxed text-muted md:text-base"
        >
          {{ t('agents.cta.body') }}
        </p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-6">
          <InstallCommand command="npx pixsame init --hook" />
          <PxButton
            variant="ghost"
            :to="`${repo}/packages/cli/README.md#snap-url`"
            >{{ t('agents.cta.reference') }} →</PxButton
          >
        </div>
      </div>
    </section>
  </div>
</template>
