<script setup lang="ts">
// What `pixsame snap --only` prints after an edit, in a terminal frame. The output is the example
// of the CLI README, word for word; it is code, so it is not translated.
const { t } = useI18n();
</script>

<template>
  <figure
    class="overflow-hidden rounded-lg border border-glass-border bg-[var(--px-code-bg)] text-left shadow-glass"
    :aria-label="t('agents.terminal.demo')"
  >
    <figcaption
      class="flex items-center gap-3 border-b border-hairline px-4 py-2.5"
    >
      <span class="flex gap-1.5" aria-hidden="true">
        <span class="size-2.5 rounded-full bg-[#ff5f57]" /><span
          class="size-2.5 rounded-full bg-[#febc2e]"
        /><span class="size-2.5 rounded-full bg-[#28c840]" />
      </span>
      <span class="font-mono text-[11px] tracking-[0.1em] text-muted">{{
        t('agents.terminal.label')
      }}</span>
    </figcaption>
    <div
      class="space-y-3 px-[18px] py-4 font-mono text-[12.5px] leading-[1.65] break-words"
    >
      <p>
        <span class="text-faint" aria-hidden="true">$ </span>npx pixsame snap
        http://localhost:3000/cart --only '.checkout-button'
      </p>
      <p class="text-muted">
        http://localhost:3000/cart at 1280x800: 3 changes since the first
        capture on commit 25b0fb7, 1 of them NOT on .checkout-button:
      </p>
      <ul class="space-y-2">
        <li class="border-l-2 border-coral pl-3">
          <strong class="font-semibold text-coral-text">OUTSIDE:</strong> text
          changed on h1: "Cart" → "Basket"
        </li>
        <li class="border-l-2 border-hairline pl-3">
          button.checkout "Checkout":
          <span class="text-blue-text">border-radius 8px → 4px</span>,
          <span class="text-blue-text">padding 12px → 16px</span>; resized
          80.3x39 → 88.3x47
        </li>
        <li class="border-l-2 border-hairline pl-3">
          1 element moved down by 8 px: p "Total: 24.99"
        </li>
      </ul>
    </div>
  </figure>
</template>
