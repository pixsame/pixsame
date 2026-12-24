---
title: GitHub App
description: Wyniki regresji wizualnej jako check i komentarz w pull requeście oraz akceptacja baseline'ów jednym kliknięciem.
order: 10
reviewed: false
---

# GitHub App

GitHub App pixsame pokazuje w pull requeście zrzuty ekranu z uruchomienia CI. Osoba robiąca review akceptuje tam nowe baseline'y, bez pobierania brancha i bez ponownego uruchamiania testów.

## Co robi aplikacja

Po zakończeniu uruchomienia workflow aplikacja:

1. pobiera artefakt z [manifestem](/docs/reference/manifest) i obrazami;
2. tworzy check run o nazwie `pixsame` oraz check z przyciskiem **Approve** dla każdego z pierwszych 10 zrzutów, które nie przeszły;
3. dodaje jeden komentarz w pull requeście, gdy coś wymaga uwagi. Przy pierwszych 20 zrzutach, które nie przeszły, pokazuje stary obraz, diff i nowy obraz. Zrzuty, które przeszły, są zwinięte.

Uruchomienie, w którym wszystko przechodzi, dostaje tylko check. Jeśli pull request ma już komentarz z raportem, aplikacja go aktualizuje.

Akceptacja odbywa się przyciskiem na checku albo komentarzem `/pixsame approve`. Aplikacja zapisuje wtedy nowe obrazy baseline w commicie na branchu pull requesta. Autorem commita jest osoba, która zaakceptowała zmianę. Więcej w [Przegląd i akceptacja](/docs/integrations/github-app-review).

## Współpraca z narzędziami

- [Plugin dla Cypress](/docs/integrations/cypress-plugin) i [plugin dla Playwright](/docs/integrations/playwright-reporter): oba zapisują manifest.
- [Vitest](/docs/integrations/vitest): wkrótce. Będzie zapisywał ten sam manifest.
- Każde inne narzędzie, które zapisuje [manifest](/docs/reference/manifest).

## Instalacja

1. Otworzyć [aplikację pixsame na GitHubie](https://github.com/apps/pixsame) i wybrać **Install**.
2. Wskazać konto lub organizację, a następnie wszystkie repozytoria albo tylko wybrane.
3. [Skonfigurować workflow](/docs/integrations/github-app-workflow) tak, aby przesyłał artefakt.
4. Otworzyć pull request. Raport pojawi się po zakończeniu uruchomienia workflow.

Hostowana aplikacja działa pod adresem `github.pixsame.com` i jest darmowa. Można też [uruchomić własną instancję](/docs/integrations/github-app-self-hosting).

## Dalej

- [Konfiguracja workflow](/docs/integrations/github-app-workflow)
- [Konfiguracja aplikacji](/docs/integrations/github-app-config)
- [Przegląd i akceptacja](/docs/integrations/github-app-review)
- [Bezpieczeństwo i uprawnienia](/docs/integrations/github-app-security)
- [Prywatność i dane](/docs/integrations/github-app-privacy)
- [Rozwiązywanie problemów](/docs/integrations/github-app-troubleshooting)
