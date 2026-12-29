---
title: Analysis-Paket
description: '`@pixsame/analysis`: beschreibt in Worten, was sich in einem fehlgeschlagenen Screenshot-Vergleich geändert hat, ohne Modell und ohne Netzwerk.'
order: 6
reviewed: false
---

# Analysis-Paket

`@pixsame/analysis` beschreibt, was sich in einem fehlgeschlagenen Screenshot-Vergleich geändert hat: die geänderten Bereiche, Layout-Verschiebungen, ob es nach Rendering-Rauschen aussieht, einen Satz und einen Schlüssel, der dieselbe Änderung über mehrere Screenshots gruppiert. Die Plugins für Cypress, Playwright und Vitest nutzen es und halten das Ergebnis im [Manifest](/docs/reference/manifest) unter `extra.pixsame.analysis` fest. Es ist in Version 0.x, die API kann sich also vor 1.0 noch ändern. Nutzen Sie das Paket direkt, um einen eigenen Adapter oder eigene Werkzeuge zu bauen.

- Installation, API und die Funktionsweise stehen auf der [Produktseite](/products/analysis).
- Die [Manifest](/docs/reference/manifest)-Seite erklärt, was ein Lauf aufzeichnet und wo die Spezifikation zu finden ist.
