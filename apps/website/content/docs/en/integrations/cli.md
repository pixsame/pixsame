---
title: pixsame CLI
description: 'The pixsame command line: review failed comparisons, refresh old baselines and check what an edit changed on a page.'
order: 5
---

# pixsame CLI

The `pixsame` command line works with every pixsame runner. `review` opens the failed comparisons of the last run and replaces baselines, `baselines` refreshes baselines saved before page layouts were recorded, and `snap` says what changed on a page since you started editing. It is at 0.x, so options may still change before 1.0.

- Install, every command and option, and the `snap` exit codes are on the [product page](/products/cli).
- `review` reads the run [manifest](/docs/reference/manifest) that the runners write. Baselines saved by an older version keep working; see [Old baselines](/docs/getting-started/old-baselines).
