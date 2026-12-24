---
title: Konfiguracja workflow
description: Przesyłanie manifestu i folderów ze snapshotami jako artefaktu, aby GitHub App mogła raportować w pull requeście.
order: 11
reviewed: false
---

# Konfiguracja workflow

Aplikacja czyta jeden artefakt workflow. Manifest i foldery ze snapshotami należy przesłać w jednym kroku, także wtedy, gdy testy padają: właśnie takie uruchomienie wymaga review.

Workflow powinien działać na zdarzeniu `pull_request`. Aplikacja raportuje uruchomienia wywołane przez `pull_request`, `pull_request_target` i `push`, które należą do otwartego pull requesta.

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

Plugin zapisuje manifest w pliku `<screenshotsFolder>/visual-regression-manifest.<testingType>.json`, domyślnie w `cypress/screenshots/`. Baseline'y oraz pliki `.actual.png` i `.diff.png` z nieudanych porównań leżą w `__image_snapshots__` obok każdego speca, chyba że zmieniono `imagesPath`. W testach komponentowych folder leży obok speca, na przykład `src/**/__image_snapshots__/**`: należy go dodać do `path`.

Opcja `pluginVisualRegressionUpdateImages` w tym jobie musi pozostać wyłączona. Aplikacja potrzebuje plików `.actual.png`.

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

Każdy worker Playwright zapisuje własny manifest w `test-results/visual-regression-manifest.playwright.w<n>.json`. Aplikacja je scala. Baseline'y oraz pliki `.actual.png` i `.diff.png` leżą domyślnie w `__image_snapshots__` obok każdego pliku testowego. Jeśli zmieniono `imagesPath` albo folder z testami, trzeba zmienić `path`.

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

Każdy projekt Vitest (instancja przeglądarki) zapisuje własny manifest w `test-results/visual-regression-manifest.vitest.<project>.json`. Aplikacja je scala. Baseline'y oraz pliki `.actual.png` i `.diff.png` leżą domyślnie w `__image_snapshots__` obok każdego pliku testowego. Jeśli zmieniono `imagesPath` albo folder z testami, trzeba zmienić `path`.

## Zasady dla artefaktu

- Należy użyć jednego kroku `upload-artifact` ze wszystkimi ścieżkami, jak wyżej. Obrazy zachowują położenie względem manifestu.
- Nazwa artefaktu może być dowolna, chyba że ustawiono `artifacts` w [konfiguracji](/docs/integrations/github-app-config). Równoległe joby mogą przesłać kilka artefaktów. Aplikacja je scala.
- Wszystkie artefakty jednego uruchomienia razem mogą mieć do 256 MiB, a pojedynczy plik w artefakcie do 16 MiB. Artefakt, który nie mieści się w pozostałym limicie, jest pomijany, z adnotacją w raporcie. Większy plik jest odrzucany.
- Aplikacja zachowuje z artefaktu każdy plik `.json` i `.png` do 16 MiB i nic więcej.

Inne narzędzia: obok obrazów należy zapisać [manifest](/docs/reference/manifest) i przesłać oba w ten sam sposób.
