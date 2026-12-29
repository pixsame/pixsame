---
title: CLI pixsame
description: "CLI pixsame: przegląd nieudanych porównań, odświeżanie starych baseline'ów i sprawdzanie, co zmieniła edycja strony."
order: 5
reviewed: false
---

# CLI pixsame

Wiersz poleceń `pixsame` działa z każdym runnerem pixsame. `review` otwiera nieudane porównania ostatniego uruchomienia i zastępuje baseline'y, `baselines` odświeża baseline'y zapisane, zanim rejestrowano układ strony, a `snap` mówi, co zmieniło się na stronie od początku edycji. Jest w wersji 0.x, więc opcje mogą się jeszcze zmienić przed 1.0.

- Instalacja, wszystkie polecenia i opcje oraz kody wyjścia `snap` są na [stronie produktu](/products/cli).
- `review` czyta [manifest](/docs/reference/manifest) zapisywany przez runnery. Baseline'y zapisane przez starszą wersję nadal działają; zob. [Stare baseline'y](/docs/getting-started/old-baselines).
