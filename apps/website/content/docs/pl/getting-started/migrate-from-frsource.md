---
title: Migracja z @frsource
description: Przejdź z @frsource/cypress-plugin-visual-regression-diff na @pixsame/cypress-plugin-visual-regression-diff w jednym kroku.
order: 3
reviewed: false
---

# Migracja z @frsource

## Dlaczego pakiet się przeniósł

Plugin zaczynał jako `@frsource/cypress-plugin-visual-regression-diff`. Teraz jest w organizacji [pixsame](https://github.com/pixsame), obok formatu manifestu i pozostałych narzędzi, i publikujemy go jako `@pixsame/cypress-plugin-visual-regression-diff`. Stara nazwa jest zamrożona. Nie pójdą tam już żadne wydania, więc poprawki trafią do ciebie dopiero, gdy się przesiądziesz.

## Co się właściwie zmienia

To zależy od wersji, z której przechodzisz.

### Z 4.x

Tylko nazwa. `@pixsame` 1.0.0 to dokładnie ten sam kod co `@frsource` 4.3.0, więc obrazy baseline, konfiguracja i komendy `cy.*` działają bez zmian.

### Z 3.x lub starszej

Nazwa oraz aktualizacja do 4.x, która zmieniła cztery rzeczy:

- Pliki baseline nazywają się `name_#0.png`, a 3.x zapisywał `name #0.png`. Plugin nie znajdzie baseline pod starą nazwą i bez ostrzeżenia utworzy nowe.
- Opcja `imagesDir` została usunięta. `imagesDir: 'snaps'` zmienia się w `imagesPath: '{spec_path}/snaps'` (jako opcja pluginu: `pluginVisualRegressionImagesPath`).
- Wymagany jest Cypress 13 lub nowszy.
- W Cypress 15.10 i nowszych opcje pluginu są czytane z `expose`, a już nie z `env`. Przenieś każdy klucz `pluginVisualRegression*` z `env`, `cypress.env.json` i `--env` do `expose`, inaczej plugin je zignoruje. Szczegóły są w [przewodniku migracji](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#40x---41x).

Opisana niżej komenda migrate zmienia nazwy plików baseline i wypisuje resztę.

## Użyj komendy migrate

Ostatnie wydania `@frsource` zawierają komendę, która zrobi zmianę nazwy za ciebie. Przechodzi przez każdy `package.json` poniżej bieżącego katalogu i podmienia zależność, przepisuje importy i odwołania do typów w plikach konfiguracji i support, a potem instaluje ponownie tym menedżerem pakietów, który znajdzie:

```bash
npx @frsource/cypress-plugin-visual-regression-diff@latest migrate
```

Nie pomijaj `@latest`. Bez niego `npx` uruchomi kopię zainstalowaną w projekcie, a wersje starsze niż 4.3 nie mają komendy `migrate`.

Zanim cokolwiek zapisze, wypisuje pliki, które zamierza ruszyć, i czeka na twoje „tak”.

| Flaga          | Co robi                                         |
| -------------- | ----------------------------------------------- |
| `--dry-run`    | Tylko wypisuje pliki, które zostałyby zmienione |
| `--yes`        | Pomija pytanie o zgodę (wymagane w CI)          |
| `--no-install` | Pomija krok instalacji                          |

W projekcie na 3.x lub starszej komenda robi dodatkowo trzy rzeczy:

- Zmienia nazwę każdego pliku baseline zapisanego przez 3.x, razem z leżącymi obok plikami `.actual` i `.diff`. Nie rusza obrazów, których plugin nie zapisał, ani baseline, którego nowa nazwa jest już zajęta.
- Wypisuje miejsca, w których używasz `imagesDir`, oraz linie ustawiające klucze `pluginVisualRegression*`. Te poprawiasz samodzielnie.
- Zatrzymuje się przed zapisaniem czegokolwiek, jeśli twój Cypress jest starszy niż 13.

Po aktualizacji pierwszy udany przebieg testów zapisze każdy baseline ponownie w formacie 4.x, więc w gicie wszystkie pokażą się jako zmienione.

Jeśli nazwę pakietu zmieniłeś już ręcznie, nadal możesz uruchomić komendę: zmieni nazwy plików baseline pozostawionych przez 3.x.

## Wolisz zrobić to ręcznie?

Dwa kroki. Podmień pakiet, a potem znajdź i zamień nazwę w importach:

```bash
npm uninstall @frsource/cypress-plugin-visual-regression-diff
npm install --save-dev @pixsame/cypress-plugin-visual-regression-diff
```

```diff
-import '@frsource/cypress-plugin-visual-regression-diff';
+import '@pixsame/cypress-plugin-visual-regression-diff';
-import { initPlugin } from '@frsource/cypress-plugin-visual-regression-diff/plugins';
+import { initPlugin } from '@pixsame/cypress-plugin-visual-regression-diff/plugins';
```

Miejsce, które łatwo przeoczyć: jeśli pakiet jest wpisany w `compilerOptions.types` w `tsconfig.json`, zmień nazwę również tam, bo inaczej `tsc` poskarży się na definicję typów, której nie może znaleźć.

Przechodząc z 3.x lub starszej, wprowadź ręcznie także cztery zmiany opisane wyżej.
