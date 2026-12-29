---
title: Paczka analysis
description: '`@pixsame/analysis`: opisuje słowami, co zmieniło się w nieudanym porównaniu zrzutów ekranu, bez modelu i bez sieci.'
order: 6
reviewed: false
---

# Paczka analysis

`@pixsame/analysis` opisuje, co zmieniło się w nieudanym porównaniu zrzutów ekranu: zmienione obszary, przesunięcia układu, ocenę, czy to szum renderowania, jedno zdanie oraz klucz grupujący tę samą zmianę w wielu zrzutach. Korzystają z niej pluginy dla Cypress, Playwright i Vitest i zapisują wynik w [manifeście](/docs/reference/manifest) pod `extra.pixsame.analysis`. Paczka jest w wersji 0.x, więc API może się jeszcze zmienić przed 1.0. Można jej użyć bezpośrednio do budowy własnego adaptera lub narzędzia.

- Instalacja, API i sposób działania są na [stronie produktu](/products/analysis).
- Strona [manifestu](/docs/reference/manifest) wyjaśnia, co zapisuje uruchomienie i gdzie znaleźć specyfikację.
