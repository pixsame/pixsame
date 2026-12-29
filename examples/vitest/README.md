# Vitest + @pixsame/vitest-visual-regression-diff

A one-page example with a single visual test (`cart.test.ts`) in Vitest browser mode. `DEMO_STATE=v2` renders the page with a promo banner and a different button radius, so the test fails and says what changed.

It is also what `scripts/record-gifs/vitest.mjs` runs to record the hero GIF of the package README.

```bash
pnpm install && pnpm build   # in the repository root
cd examples/vitest
pnpm test                    # first run writes the baseline
DEMO_STATE=v2 pnpm test      # fails: the page changed
pnpm review                  # review the change in the browser
```
