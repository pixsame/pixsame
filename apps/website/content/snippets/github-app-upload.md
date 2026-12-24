---
title: visual.yml
---

```yaml
- run: npx playwright test
- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: visual-regression
    path: |
      test-results/visual-regression-manifest.*.json
      tests/**/__image_snapshots__/**
```
