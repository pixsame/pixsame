---
title: Konfiguration
description: Die optionale Datei .github/pixsame.yml der pixsame GitHub App, mit allen Schlüsseln und ihren Standardwerten.
order: 12
reviewed: false
---

# Konfiguration

Für die übliche Einrichtung brauchen Sie keine Konfiguration. Um etwas zu ändern, fügen Sie Ihrem Repository die Datei `.github/pixsame.yml` hinzu. Die App liest sie vom Default-Branch, eine Änderung gilt also erst nach dem Merge. Hat das Repository keine solche Datei, sucht die App sie im Repository `.github` Ihrer Organisation.

```yaml
# alle Schlüssel sind optional; dies sind die Standardwerte
version: 1
artifacts: ['**']
perImageChecks: 10
images: true
snapshotDirs: []
```

Eine Datei mit einem falschen Wert oder einem unbekannten Schlüssel ist als Ganzes ungültig. Die App verwendet dann die Standardwerte und weist im Bericht darauf hin.

## Schlüssel

| Schlüssel           | Standard                                          | Funktion                                                                                                                              |
| ------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `version`           | `1`                                               | Version dieser Datei. `1` ist die einzige.                                                                                            |
| `artifacts`         | `['**']`                                          | Namen der Artefakte, die gelesen werden, als Globs.                                                                                   |
| `manifestGlob`      | `**/visual-regression-manifest{,.*}.json`         | Welche Dateien in einem Artefakt Manifeste sind, als Glob.                                                                            |
| `projectRoot`       | `''`                                              | Ordner des Manifests im Repository, für Manifeste, die ihn nicht angeben. Nutzen Sie es in einem Monorepo.                            |
| `commentCommand`    | `approve-visuals`                                 | Kommando, das freigibt. Standard ist `/approve-visuals`. `/pixsame approve` funktioniert immer.                                       |
| `snapshotDirs`      | `[]`                                              | Ordner, in die Baselines geschrieben werden dürfen, zum Beispiel `['cypress/e2e']`. Leer heißt: keine Grenze außer den festen Regeln. |
| `perImageChecks`    | `10`                                              | Wie viele fehlgeschlagene Screenshots einen eigenen Check mit **Approve**-Button bekommen. `0` schaltet sie aus.                      |
| `images`            | `true`                                            | `false` macht den Bericht rein textbasiert. Die App liefert dann keine Bilder aus.                                                    |
| `imageTtlDays`      | `14`                                              | Tage, die ein Bildlink gültig ist. Der Server kann den Wert begrenzen.                                                                |
| `maxCommentEntries` | `20`                                              | Wie viele fehlgeschlagene Screenshots im Kommentar Bilder zeigen. Die übrigen stehen in einer eingeklappten Liste.                    |
| `checkName`         | `pixsame`                                         | Name des Sammel-Checks. Checks einzelner Screenshots heißen `<checkName>: <screenshot>`.                                              |
| `commitMessage`     | `test: approve visual baselines ({count} images)` | Nachricht des Freigabe-Commits. Platzhalter: `{count}`, `{names}`, `{user}`, `{run}`.                                                 |

## Wann Sie was setzen

- Screenshots mit sensiblen Inhalten: Setzen Sie `images: false`. Siehe [Datenschutz und Daten](/docs/integrations/github-app-privacy).
- Mehrere Artefakte, nur einige davon mit Screenshots: Führen Sie die Namen in `artifacts` auf.
- Baselines in neuen Ordnern: Fügen Sie den Ordner zu `snapshotDirs` hinzu. Dann deckt "Approve all" auch neue Baselines dort ab. Siehe [Prüfen und freigeben](/docs/integrations/github-app-review).
- Viele fehlgeschlagene Screenshots: Erhöhen Sie `perImageChecks` (höchstens 50).
