---
title: Workflow einrichten
description: Laden Sie das Manifest und die Snapshot-Ordner als Artefakt hoch, damit die GitHub App im Pull Request berichten kann.
order: 11
reviewed: false
---

# Workflow einrichten

Die App liest ein Workflow-Artefakt. Laden Sie das Manifest und die Snapshot-Ordner in einem einzigen Schritt hoch, und laden Sie auch dann hoch, wenn die Tests fehlschlagen: Gerade ein fehlgeschlagener Lauf ist der, den Sie prüfen möchten.

Führen Sie den Workflow bei `pull_request` aus. Die App berichtet zu Läufen, die durch `pull_request`, `pull_request_target` und `push` ausgelöst wurden und zu einem offenen Pull Request gehören.

## Cypress

```yaml
name: visual
on: pull_request
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx cypress run
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: visual-regression
          path: |
            cypress/screenshots/visual-regression-manifest.*.json
            cypress/**/__image_snapshots__/**
```

Das Plugin schreibt das Manifest nach `<screenshotsFolder>/visual-regression-manifest.<testingType>.json`, standardmäßig in `cypress/screenshots/`. Baselines sowie die Dateien `.actual.png` und `.diff.png` fehlgeschlagener Vergleiche liegen in `__image_snapshots__` neben jeder Spec, sofern Sie `imagesPath` nicht geändert haben. Bei Component-Tests liegt der Ordner neben der Spec, zum Beispiel `src/**/__image_snapshots__/**`: Fügen Sie ihn zu `path` hinzu.

Lassen Sie `pluginVisualRegressionUpdateImages` in diesem Job ausgeschaltet. Die App braucht die `.actual.png`-Dateien.

## Playwright

```yaml
name: visual
on: pull_request
jobs:
  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npx playwright test
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: visual-regression
          path: |
            test-results/visual-regression-manifest.*.json
            tests/**/__image_snapshots__/**
```

Jeder Playwright-Worker schreibt sein eigenes Manifest nach `test-results/visual-regression-manifest.playwright.w<n>.json`. Die App führt sie zusammen. Baselines sowie die Dateien `.actual.png` und `.diff.png` liegen standardmäßig in `__image_snapshots__` neben jeder Testdatei. Wenn Sie `imagesPath` oder den Ordner Ihrer Tests geändert haben, passen Sie `path` an.

## Vitest

```yaml
name: visual
on: pull_request
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx vitest run
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: visual-regression
          path: |
            test-results/visual-regression-manifest.*.json
            src/**/__image_snapshots__/**
```

Jedes Vitest-Projekt (Browser-Instanz) schreibt sein eigenes Manifest nach `test-results/visual-regression-manifest.vitest.<project>.json`. Die App führt sie zusammen. Baselines sowie die Dateien `.actual.png` und `.diff.png` liegen standardmäßig in `__image_snapshots__` neben jeder Testdatei. Wenn Sie `imagesPath` oder den Ordner Ihrer Tests geändert haben, passen Sie `path` an.

## Regeln für das Artefakt

- Verwenden Sie einen einzigen `upload-artifact`-Schritt mit allen Pfaden, wie oben. Die Bilder behalten ihre Position relativ zum Manifest.
- Jeder Artefaktname funktioniert, solange Sie nicht `artifacts` in [der Konfiguration](/docs/integrations/github-app-config) setzen. Parallele Jobs können mehrere Artefakte hochladen. Die App führt sie zusammen.
- Alle Artefakte eines Laufs zusammen dürfen bis zu 256 MiB groß sein, eine einzelne Datei in einem Artefakt bis zu 16 MiB. Ein Artefakt, das in den Rest nicht mehr passt, wird übersprungen, mit einem Hinweis im Bericht. Eine größere Datei wird verworfen.
- Die App behält aus dem Artefakt jede `.json`- und `.png`-Datei bis 16 MiB und sonst nichts.

Andere Tools: Schreiben Sie ein [Manifest](/docs/reference/manifest) neben die Bilder und laden Sie beides auf dieselbe Weise hoch.
