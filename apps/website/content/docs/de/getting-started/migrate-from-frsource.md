---
title: Migration von @frsource
description: Wechseln Sie in einem Schritt von @frsource/cypress-plugin-visual-regression-diff zu @pixsame/cypress-plugin-visual-regression-diff.
order: 3
reviewed: false
---

# Migration von @frsource

## Warum das Paket umgezogen ist

Das Plugin hat als `@frsource/cypress-plugin-visual-regression-diff` angefangen. Jetzt gehört es zur [pixsame](https://github.com/pixsame)-Organisation, neben dem Manifest-Format und den anderen Tools, und wird als `@pixsame/cypress-plugin-visual-regression-diff` veröffentlicht. Der alte Name ist eingefroren. Dort erscheinen keine Releases mehr, Fixes erreichen Sie also erst, wenn Sie gewechselt haben.

## Was sich wirklich ändert

Das hängt von der Version ab, von der Sie kommen.

### Von 4.x

Nur der Name. `@pixsame` 1.0.0 ist exakt der Code von `@frsource` 4.3.0, Ihre Baseline-Bilder, Ihre Konfiguration und die `cy.*`-Commands funktionieren also unverändert weiter.

### Von 3.x oder älter

Der Name und dazu das Upgrade auf 4.x, das vier Dinge geändert hat:

- Baseline-Dateien heißen `name_#0.png`, 3.x schrieb `name #0.png`. Baselines unter dem alten Namen findet das Plugin nicht und legt ohne Hinweis neue an.
- Die Option `imagesDir` wurde entfernt. Aus `imagesDir: 'snaps'` wird `imagesPath: '{spec_path}/snaps'` (als Plugin-Option: `pluginVisualRegressionImagesPath`).
- Cypress 13 oder neuer ist erforderlich.
- Ab Cypress 15.10 werden Plugin-Optionen aus `expose` gelesen und nicht mehr aus `env`. Verschieben Sie jeden `pluginVisualRegression*`-Schlüssel aus `env`, `cypress.env.json` und `--env` nach `expose`, sonst ignoriert das Plugin sie. Details stehen im [Migrationsleitfaden](https://github.com/pixsame/pixsame/blob/main/packages/cypress-plugin-visual-regression-diff/MIGRATION.md#40x---41x).

Der unten beschriebene migrate-Command benennt die Baselines um und listet den Rest auf.

## Den migrate-Command verwenden

Die letzten `@frsource`-Releases bringen einen Command mit, der die Umbenennung für Sie erledigt. Er geht jede `package.json` unterhalb des aktuellen Verzeichnisses durch und tauscht die Abhängigkeit aus, schreibt Imports und Typreferenzen in Ihren Config- und Support-Dateien um und installiert dann mit dem Paketmanager neu, den er vorfindet:

```bash
npx @frsource/cypress-plugin-visual-regression-diff@latest migrate
```

Lassen Sie `@latest` nicht weg. Ohne es führt `npx` die in Ihrem Projekt installierte Kopie aus, und Versionen vor 4.3 haben keinen `migrate`-Command.

Bevor er irgendetwas schreibt, listet er die Dateien auf, die er anfassen wird, und wartet auf ein Ja.

| Flag           | Wirkung                                           |
| -------------- | ------------------------------------------------- |
| `--dry-run`    | Nur die Dateien auflisten, die sich ändern würden |
| `--yes`        | Rückfrage überspringen (in CI erforderlich)       |
| `--no-install` | Installationsschritt überspringen                 |

In einem Projekt auf 3.x oder älter erledigt der Command zusätzlich Folgendes:

- Er benennt jede Baseline um, die 3.x geschrieben hat, zusammen mit den `.actual`- und `.diff`-Dateien daneben. Bilder, die nicht vom Plugin stammen, bleiben unberührt, ebenso eine Baseline, deren neuer Name schon vergeben ist.
- Er listet die Stellen auf, an denen Sie `imagesDir` verwenden, und die Zeilen, die `pluginVisualRegression*`-Schlüssel setzen. Diese ändern Sie selbst.
- Er bricht ab, bevor er etwas schreibt, wenn Ihr Cypress älter als 13 ist.

Nach dem Upgrade schreibt der erste erfolgreiche Testlauf jede Baseline im 4.x-Format neu. Rechnen Sie also damit, dass Git alle als geändert anzeigt.

Wenn Sie das Paket schon von Hand umbenannt haben, können Sie den Command trotzdem ausführen: Er benennt die Baselines um, die 3.x hinterlassen hat.

## Lieber von Hand?

Zwei Schritte. Paket tauschen, dann den Namen in Ihren Imports suchen und ersetzen:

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

Eine Stelle, die gern übersehen wird: Steht das Paket in `compilerOptions.types` einer `tsconfig.json`, benennen Sie es auch dort um, sonst beschwert sich `tsc` über eine Typdefinition, die es nicht findet.

Wenn Sie von 3.x oder älter kommen, nehmen Sie auch die vier oben beschriebenen Änderungen von Hand vor.
