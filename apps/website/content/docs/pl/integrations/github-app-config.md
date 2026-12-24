---
title: Konfiguracja aplikacji
description: Opcjonalny plik .github/pixsame.yml dla GitHub App pixsame, ze wszystkimi kluczami i ich wartościami domyślnymi.
order: 12
reviewed: false
---

# Konfiguracja aplikacji

Przy typowym użyciu konfiguracja nie jest potrzebna. Aby coś zmienić, należy dodać do repozytorium plik `.github/pixsame.yml`. Aplikacja czyta go z domyślnego brancha, więc zmiana zaczyna obowiązywać po zmergowaniu. Jeśli repozytorium nie ma takiego pliku, aplikacja szuka go w repozytorium `.github` organizacji.

```yaml
# wszystkie klucze są opcjonalne; to są wartości domyślne
version: 1
artifacts: ['**']
perImageChecks: 10
images: true
snapshotDirs: []
```

Plik z błędną wartością lub nieznanym kluczem jest nieważny w całości. Aplikacja używa wtedy wartości domyślnych i informuje o tym w raporcie.

## Klucze

| Klucz               | Domyślnie                                         | Działanie                                                                                                                                 |
| ------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `version`           | `1`                                               | Wersja tego pliku. `1` jest jedyną.                                                                                                       |
| `artifacts`         | `['**']`                                          | Nazwy artefaktów do odczytu, jako wzorce glob.                                                                                            |
| `manifestGlob`      | `**/visual-regression-manifest{,.*}.json`         | Które pliki w artefakcie są manifestami, jako wzorzec glob.                                                                               |
| `projectRoot`       | `''`                                              | Folder manifestu w repozytorium, dla manifestów, które go nie podają. Przydatne w monorepo.                                               |
| `commentCommand`    | `approve-visuals`                                 | Polecenie akceptujące. Domyślnie jest to `/approve-visuals`. Polecenie `/pixsame approve` działa zawsze.                                  |
| `snapshotDirs`      | `[]`                                              | Foldery, do których wolno zapisywać baseline'y, na przykład `['cypress/e2e']`. Pusta lista oznacza brak limitu poza wbudowanymi regułami. |
| `perImageChecks`    | `10`                                              | Ile zrzutów, które nie przeszły, dostaje własny check z przyciskiem **Approve**. `0` wyłącza te checki.                                   |
| `images`            | `true`                                            | `false` ogranicza raport do tekstu. Aplikacja nie udostępnia wtedy obrazów.                                                               |
| `imageTtlDays`      | `14`                                              | Przez ile dni działa link do obrazu. Serwer może ten czas ograniczyć.                                                                     |
| `maxCommentEntries` | `20`                                              | Ile zrzutów, które nie przeszły, pokazuje obrazy w komentarzu. Reszta jest na zwiniętej liście.                                           |
| `checkName`         | `pixsame`                                         | Nazwa zbiorczego checka. Checki pojedynczych zrzutów mają nazwę `<checkName>: <screenshot>`.                                              |
| `commitMessage`     | `test: approve visual baselines ({count} images)` | Komunikat commita z akceptacją. Placeholdery: `{count}`, `{names}`, `{user}`, `{run}`.                                                    |

## Co kiedy ustawić

- Zrzuty z wrażliwą zawartością: ustawić `images: false`. Zobacz [Prywatność i dane](/docs/integrations/github-app-privacy).
- Kilka artefaktów, a zrzuty tylko w części z nich: wymienić ich nazwy w `artifacts`.
- Baseline'y w nowych folderach: dodać folder do `snapshotDirs`. Wtedy "Approve all" obejmuje także nowe baseline'y w tym miejscu. Zobacz [Przegląd i akceptacja](/docs/integrations/github-app-review).
- Wiele zrzutów, które nie przeszły: zwiększyć `perImageChecks` (maksymalnie 50).
