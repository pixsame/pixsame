<script setup lang="ts">
// Product page of the GitHub App. Text only: no screenshot or mock-up of the report, the code samples are real.
const { t } = useI18n();
const localePath = useLocalePath();
useSeoMeta({
  title: () => t('githubApp.seoTitle'),
  description: () => t('githubApp.seoDescription'),
});

const installUrl = 'https://github.com/apps/pixsame';
const steps = [
  { key: 's1', command: 'actions/upload-artifact@v4' },
  { key: 's2', command: 'check run: pixsame' },
  { key: 's3', command: '/pixsame approve' },
] as const;
const facts = ['diff', 'checks', 'approve', 'commit', 'same', 'setup'] as const;
const safe = ['write', 'paths', 'bound', 'dirs'] as const;
</script>

<template>
  <div>
    <section
      class="px-container grid grid-cols-1 items-center gap-12 pt-8 pb-10 md:pt-14 md:pb-16 lg:grid-cols-12 lg:pt-[74px]"
    >
      <div class="min-w-0 lg:col-span-6">
        <p class="flex items-center gap-3">
          <img
            src="/brand/pixsame-signet-light.svg"
            alt=""
            width="32"
            height="32"
            class="size-8 in-[.dark]:hidden"
          />
          <img
            src="/brand/pixsame-signet-dark.svg"
            alt=""
            width="32"
            height="32"
            class="hidden size-8 in-[.dark]:block"
          />
          <span class="px-eyebrow">{{ t('githubApp.eyebrow') }}</span>
        </p>
        <h1 class="mt-6 text-[clamp(2.3rem,5.2vw,3.7rem)] leading-[1.05]">
          {{ t('githubApp.title') }}
        </h1>
        <p class="mt-5 text-lg leading-[1.25] tracking-[-0.005em] md:text-2xl">
          {{ t('githubApp.tagline') }}
        </p>
        <p
          class="mt-4 max-w-[560px] text-sm leading-[1.6] text-muted md:text-[16.5px]"
        >
          {{ t('githubApp.body') }}
        </p>
        <div class="mt-8 flex flex-wrap items-center gap-6">
          <PxButton :to="installUrl">{{ t('githubApp.install') }}</PxButton>
          <PxButton
            variant="ghost"
            :to="localePath('/docs/integrations/github-app')"
            >{{ t('githubApp.docs') }} →</PxButton
          >
        </div>
      </div>
      <div
        class="min-w-0 space-y-4 lg:col-span-6"
        role="group"
        :aria-label="t('githubApp.demo')"
      >
        <CodeBlock
          file=".github/workflows/visual.yml"
          snippet="github-app-upload"
        />
        <CodeBlock file="pull request comment" snippet="github-app-approve" />
      </div>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="how-title"
    >
      <p class="px-eyebrow">{{ t('githubApp.how.eyebrow') }}</p>
      <h2
        id="how-title"
        class="mt-3 text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('githubApp.how.title') }}
      </h2>
      <ol class="mt-8 grid grid-cols-1 gap-2.5 md:gap-4 lg:grid-cols-3">
        <li
          v-for="(step, i) in steps"
          :key="step.key"
          class="px-glass flex min-w-0 flex-col !rounded-lg p-5"
          :class="step.key === 's3' && '!border-coral/35 !bg-coral/15'"
        >
          <span class="font-mono text-xs text-coral-text" aria-hidden="true"
            >0{{ i + 1 }}</span
          >
          <h3 class="mt-3 !font-sans text-[17px] font-semibold">
            {{ t(`githubApp.how.${step.key}.title`) }}
          </h3>
          <p class="mt-2 flex-1 text-sm leading-relaxed text-muted">
            {{ t(`githubApp.how.${step.key}.body`) }}
          </p>
          <p
            class="mt-4 rounded-md bg-chip px-3 py-2 font-mono text-[11.5px] leading-relaxed break-words"
          >
            {{ step.command }}
          </p>
        </li>
      </ol>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="get-title"
    >
      <p class="px-eyebrow">{{ t('githubApp.get.eyebrow') }}</p>
      <h2
        id="get-title"
        class="mt-3 text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('githubApp.get.title') }}
      </h2>
      <ul class="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        <li v-for="f in facts" :key="f" class="border-t border-hairline pt-4">
          <h3 class="!font-sans text-[16px] font-semibold">
            {{ t(`githubApp.get.${f}.title`) }}
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-muted">
            {{ t(`githubApp.get.${f}.body`) }}
          </p>
        </li>
      </ul>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="runners-title"
    >
      <p class="px-eyebrow">{{ t('githubApp.runners.eyebrow') }}</p>
      <h2
        id="runners-title"
        class="mt-3 text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('githubApp.runners.title') }}
      </h2>
      <p
        class="mt-4 max-w-[62ch] text-sm leading-relaxed text-muted md:text-base"
      >
        {{ t('githubApp.runners.body') }}
      </p>
      <ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li>
          <AvailabilityCard
            to="/products/cypress-plugin"
            available
            :title="t('pricing.oss.cypress')"
            :body="t('pricing.oss.cypressBody')"
          />
        </li>
        <li>
          <AvailabilityCard
            to="/products/playwright-plugin"
            available
            :title="t('pricing.oss.playwright')"
            :body="t('pricing.oss.playwrightBody')"
          />
        </li>
        <li>
          <AvailabilityCard
            to="/vitest"
            :available="false"
            :title="t('pricing.oss.vitest')"
            :body="t('pricing.oss.vitestBody')"
          />
        </li>
      </ul>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="safe-title"
    >
      <p class="px-eyebrow">{{ t('githubApp.safe.eyebrow') }}</p>
      <h2
        id="safe-title"
        class="mt-3 max-w-[26ch] text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('githubApp.safe.title') }}
      </h2>
      <ul class="mt-8 grid gap-2.5 sm:grid-cols-2 md:gap-4 lg:grid-cols-4">
        <li v-for="s in safe" :key="s" class="px-glass !rounded-lg p-5">
          <h3 class="!font-sans text-[17px] font-semibold">
            {{ t(`githubApp.safe.${s}.title`) }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ t(`githubApp.safe.${s}.body`) }}
          </p>
        </li>
      </ul>
      <p class="mt-6">
        <PxButton
          variant="ghost"
          :to="localePath('/docs/integrations/github-app-security')"
          >{{ t('githubApp.safe.link') }} →</PxButton
        >
      </p>
    </section>

    <section
      class="px-container border-t border-hairline py-12 md:py-20"
      aria-labelledby="host-title"
    >
      <p class="px-eyebrow">{{ t('githubApp.host.eyebrow') }}</p>
      <h2
        id="host-title"
        class="mt-3 text-[clamp(1.7rem,3.2vw,2.1rem)] leading-[1.14]"
      >
        {{ t('githubApp.host.title') }}
      </h2>
      <div class="mt-8 grid gap-4 md:grid-cols-2">
        <div class="px-glass !rounded-lg p-5 md:p-6">
          <h3 class="!font-sans text-[17px] font-semibold">
            {{ t('githubApp.host.hosted.title') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ t('githubApp.host.hosted.body') }}
          </p>
          <p class="mt-4">
            <PxButton
              variant="ghost"
              :to="localePath('/docs/integrations/github-app-privacy')"
              >{{ t('githubApp.host.privacy') }} →</PxButton
            >
          </p>
        </div>
        <div class="px-glass !rounded-lg p-5 md:p-6">
          <h3 class="!font-sans text-[17px] font-semibold">
            {{ t('githubApp.host.own.title') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-muted">
            {{ t('githubApp.host.own.body') }}
          </p>
          <p class="mt-4">
            <PxButton
              variant="ghost"
              :to="localePath('/docs/integrations/github-app-self-hosting')"
              >{{ t('githubApp.host.selfHost') }} →</PxButton
            >
          </p>
        </div>
      </div>
    </section>

    <section class="px-container pb-24" aria-labelledby="cta-title">
      <div class="px-glass p-6 text-center md:p-12">
        <h2
          id="cta-title"
          class="text-[clamp(1.8rem,3.6vw,2.5rem)] leading-[1.1]"
        >
          {{ t('githubApp.cta.title') }}
        </h2>
        <p
          class="mx-auto mt-4 max-w-[56ch] text-sm leading-relaxed text-muted md:text-base"
        >
          {{ t('githubApp.cta.body') }}
        </p>
        <div class="mt-8 flex flex-wrap items-center justify-center gap-6">
          <PxButton :to="installUrl">{{ t('githubApp.install') }}</PxButton>
          <PxButton
            variant="ghost"
            :to="localePath('/docs/integrations/github-app')"
            >{{ t('githubApp.docs') }} →</PxButton
          >
        </div>
      </div>
    </section>
  </div>
</template>
