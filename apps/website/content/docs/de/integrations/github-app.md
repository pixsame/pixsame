---
title: GitHub App
description: Ergebnisse der visuellen Regressionstests als Check und Kommentar im Pull Request, und Baseline-Freigabe mit einem Klick.
order: 10
reviewed: false
---

# GitHub App

Die pixsame GitHub App zeigt die Screenshots eines CI-Laufs im Pull Request. Dort gibt ein Reviewer die neuen Baselines frei, ohne den Branch auszuchecken oder die Tests noch einmal laufen zu lassen.

## Was sie tut

Wenn ein Workflow-Lauf endet, macht die App Folgendes:

1. Sie lädt das Artefakt mit dem [Manifest](/docs/reference/manifest) und den Bildern herunter.
2. Sie erstellt einen Check Run namens `pixsame`, dazu einen Check mit **Approve**-Button für jeden der ersten 10 fehlgeschlagenen Screenshots.
3. Sie schreibt einen Kommentar im Pull Request, wenn etwas Aufmerksamkeit braucht. Bei den ersten 20 fehlgeschlagenen Screenshots zeigt er das alte Bild, den Diff und das neue Bild. Bestandene sind eingeklappt.

Ein Lauf, in dem alles besteht, bekommt nur den Check. Hat der Pull Request schon einen Berichtskommentar, aktualisiert die App ihn.

Ein Reviewer gibt frei, entweder mit einem Button an einem Check oder mit dem Kommentar `/pixsame approve`. Die App committet dann die neuen Baseline-Bilder auf den Branch des Pull Requests. Autor des Commits ist die Person, die freigegeben hat. Mehr dazu unter [Prüfen und freigeben](/docs/integrations/github-app-review).

## Funktioniert mit

- [Cypress-Plugin](/docs/integrations/cypress-plugin) und [Playwright-Plugin](/docs/integrations/playwright-reporter): beide schreiben das Manifest.
- [Vitest](/docs/integrations/vitest): demnächst. Es wird dasselbe Manifest schreiben.
- Jedes andere Tool, das das [Manifest](/docs/reference/manifest) schreibt.

## Installation

1. Öffnen Sie die [pixsame App auf GitHub](https://github.com/apps/pixsame) und wählen Sie **Install**.
2. Wählen Sie Ihr Konto oder Ihre Organisation, dann alle Repositories oder nur einige.
3. [Richten Sie Ihren Workflow ein](/docs/integrations/github-app-workflow), damit er das Artefakt hochlädt.
4. Öffnen Sie einen Pull Request. Der Bericht erscheint, wenn der Workflow-Lauf endet.

Die gehostete App läuft unter `github.pixsame.com` und ist kostenlos. Sie können auch [eine eigene Instanz betreiben](/docs/integrations/github-app-self-hosting).

## Weiter

- [Workflow einrichten](/docs/integrations/github-app-workflow)
- [Konfiguration](/docs/integrations/github-app-config)
- [Prüfen und freigeben](/docs/integrations/github-app-review)
- [Sicherheit und Berechtigungen](/docs/integrations/github-app-security)
- [Datenschutz und Daten](/docs/integrations/github-app-privacy)
- [Fehlerbehebung](/docs/integrations/github-app-troubleshooting)
