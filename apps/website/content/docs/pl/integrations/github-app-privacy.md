---
title: Prywatność i dane
description: Co hostowana GitHub App pixsame przechowuje, gdzie i jak długo. Bez bazy danych.
order: 15
reviewed: false
---

# Prywatność i dane

Ta strona opisuje hostowaną aplikację pod adresem `github.pixsame.com`. Opis odpowiada temu, co robi kod. [Polityka prywatności](/privacy) obejmuje pixsame.com.

## Co jest przechowywane

- **Brak bazy danych.** Aplikacja nie prowadzi kont ani historii.
- **Pliki artefaktów na dysku serwera.** Przechowywane są tylko pliki PNG i JSON z artefaktu, aby linki do obrazów nadal działały, a akceptacje mogły czytać obrazy. Archiwum zip jest usuwane od razu po rozpakowaniu.
- **Przez 24 godziny** od pobrania i łącznie nie więcej niż 1 GiB. Gdy cache jest pełny, najpierw usuwane są najstarsze artefakty. Cache jest czyszczony co godzinę.
- **Nic poza tym.** Aplikacja nie zapisuje, kto otwiera obraz. Adresu klienta używa tylko do ograniczania liczby żądań, w pamięci.
- **Logi operacyjne** serwera: obsłużone zdarzenia, nazwy repozytoriów, identyfikatory uruchomień i błędy. Nie zawierają obrazów.

## Linki do obrazów

Miniatury w raporcie aplikacja serwuje przez podpisane linki, które wygasają. Aplikacja ustala czas ważności, najwyżej 14 dni. Można go skrócić przez `imageTtlDays` w [konfiguracji](/docs/integrations/github-app-config).

- Linki są **podpisane, a nie szyfrowane**. Zawierają identyfikator instalacji, właściciela, repozytorium, identyfikator uruchomienia, identyfikator artefaktu i ścieżkę pliku, a każdy, kto ma link, może je odczytać. Podpis chroni tylko przed zmianą linku.
- Każdy, kto ma link, może otworzyć ten obraz do czasu wygaśnięcia. Dostęp do pull requesta należy ustawić z tym na uwadze.
- Gdy pliki z cache zniknęły, starszy link nadal działa: aplikacja ponownie pobiera artefakt z GitHuba, o ile GitHub wciąż go przechowuje. Okres przechowywania artefaktów ustawia się w repozytorium. Po jego upływie link odpowiada kodem `410` i obrazem zastępczym.
- GitHub pokazuje obrazy przez własne proxy obrazów, które może zachować kopię na własne potrzeby. Aplikacja nie może jej usunąć, a wygaśnięcie linku jej nie usuwa.

## Co aplikacja czyta i zapisuje na GitHubie

- Czyta artefakty uruchomień, o których raportuje, pull request, `.github/pixsame.yml` oraz informację, czy osoba akceptująca ma uprawnienia do zapisu.
- Zapisuje check runy, jeden komentarz na pull request, reakcje i commit z akceptacją. Autorem tego commita jest osoba, która zaakceptowała zmianę, z jej nazwą na GitHubie i adresem no-reply.

Pełna lista uprawnień jest w [Bezpieczeństwo i uprawnienia](/docs/integrations/github-app-security).

## Wrażliwe zrzuty

Jeśli zrzuty pokazują dane, które nie mogą opuścić własnej infrastruktury:

- Ustawić `images: false`, aby raport zawierał tylko tekst. Aplikacja nadal pobiera artefakt i zapisuje go w cache, ponieważ czyta manifest, a obrazy są jej potrzebne do akceptacji. Po prostu nie udostępnia obrazów.
- Albo [uruchomić własną instancję](/docs/integrations/github-app-self-hosting). Wtedy pliki zostają na własnym serwerze.
