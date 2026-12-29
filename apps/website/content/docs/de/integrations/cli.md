---
title: pixsame CLI
description: 'Die pixsame-Kommandozeile: fehlgeschlagene Vergleiche prüfen, alte Baselines aktualisieren und sehen, was eine Änderung an einer Seite bewirkt hat.'
order: 5
reviewed: false
---

# pixsame CLI

Die Kommandozeile `pixsame` arbeitet mit jedem pixsame-Runner. `review` öffnet die fehlgeschlagenen Vergleiche des letzten Laufs und ersetzt Baselines, `baselines` aktualisiert Baselines, die vor der Aufzeichnung des Seitenlayouts gespeichert wurden, und `snap` sagt, was sich auf einer Seite seit Beginn der Bearbeitung geändert hat. Sie ist in Version 0.x, Optionen können sich also vor 1.0 noch ändern.

- Installation, alle Befehle und Optionen sowie die Exit-Codes von `snap` stehen auf der [Produktseite](/products/cli).
- `review` liest das [Manifest](/docs/reference/manifest), das die Runner schreiben. Baselines einer älteren Version funktionieren weiter; siehe [Alte Baselines](/docs/getting-started/old-baselines).
