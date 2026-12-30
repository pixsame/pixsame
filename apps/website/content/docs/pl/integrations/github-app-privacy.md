---
title: Prywatność i dane
description: Co hostowana GitHub App pixsame przechowuje, gdzie i jak długo. Bez bazy danych.
order: 15
reviewed: false
---

# Prywatność i dane

Ta strona opisuje hostowaną aplikację pod adresem `github.pixsame.com`. Opis odpowiada temu, co robi kod. [Polityka prywatności](/privacy) jest tekstem prawnym dla pixsame.com i dla tej aplikacji. Ta strona podaje szczegóły techniczne.

## Co jest przechowywane

- **Brak bazy danych.** Aplikacja nie prowadzi kont ani historii.
- **Pliki artefaktów na dysku serwera.** Przechowywane są tylko pliki `.json` i `.png` z artefaktu, aby linki do obrazów nadal działały, a akceptacje mogły czytać obrazy. Archiwum zip jest usuwane od razu po rozpakowaniu.
- **Przez 24 godziny** po każdym pobraniu i łącznie nie więcej niż 1 GiB. Link otwarty później pobiera artefakt ponownie, a 24 godziny liczą się od nowa. Gdy cache jest pełny, najpierw usuwane są najstarsze artefakty. Cache jest czyszczony co godzinę.
- **Brak listy osób, które otwierają obraz.** Aplikacja nie prowadzi własnego rejestru, a adresu klienta używa tylko w pamięci, do ograniczania liczby żądań. Log żądań serwera zawiera jednak ten adres, patrz Logi niżej.
- **Logi operacyjne** serwera: obsłużone zdarzenia, nazwy repozytoriów, identyfikatory uruchomień i błędy. Nie zawierają obrazów. Poniższe sekcje opisują, co dodają strona setup i zdarzenia Marketplace.

## Linki do obrazów

Miniatury w raporcie aplikacja serwuje przez podpisane linki, które wygasają. Aplikacja ustala czas ważności, najwyżej 14 dni. Można go skrócić przez `imageTtlDays` w [konfiguracji](/docs/integrations/github-app-config).

- Linki są **podpisane, a nie szyfrowane**. Zawierają identyfikator instalacji, właściciela, repozytorium, identyfikator uruchomienia, identyfikator artefaktu i ścieżkę pliku, a każdy, kto ma link, może je odczytać. Podpis chroni tylko przed zmianą linku.
- Każdy, kto ma link, może otworzyć ten obraz do czasu wygaśnięcia. Dostęp do pull requesta należy ustawić z tym na uwadze.
- Gdy pliki z cache zniknęły, starszy link nadal działa: aplikacja ponownie pobiera artefakt z GitHuba, o ile GitHub wciąż go przechowuje. Okres przechowywania artefaktów ustawia się w repozytorium. Po jego upływie link odpowiada kodem `410` i obrazem zastępczym.
- GitHub pokazuje obrazy przez własne proxy obrazów, które może zachować kopię na własne potrzeby. Aplikacja nie może jej usunąć, a wygaśnięcie linku jej nie usuwa.

## Co aplikacja czyta i zapisuje na GitHubie

- Czyta artefakty uruchomień, o których raportuje, pull request, `.github/pixsame.yml` (z repozytorium albo z repozytorium `.github` organizacji) oraz informację, czy osoba akceptująca ma uprawnienia do zapisu.
- Zapisuje check runy, jeden komentarz na pull request, reakcje i commit z akceptacją. Autorem tego commita jest osoba, która zaakceptowała zmianę, z jej nazwą na GitHubie i adresem no-reply.

Pełna lista uprawnień jest w [Bezpieczeństwo i uprawnienia](/docs/integrations/github-app-security).

## Strona setup

Po zainstalowaniu aplikacji GitHub może przekierować na `/setup` na serwerze aplikacji. Ta strona działa tylko wtedy, gdy serwer ma ustawiony identyfikator i sekret klienta GitHub. Potwierdza, że instalacja należy do osoby, która ją otwiera:

- Logowanie odbywa się przez GitHub (OAuth). Aplikacja ustawia cookie o nazwie `pixsame_setup`, które działa 10 minut i zawiera losową wartość state oraz identyfikator instalacji.
- Aplikacja używa tokenu użytkownika do trzech wywołań GitHuba: `/user`, `/user/installations` i `/user/marketplace_purchases`. Potem odwołuje token. Token nie jest przechowywany.
- Strona pokazuje login, konto, na którym zainstalowano aplikację, oraz plan Marketplace, jeśli jest.

## Logi

Serwer zapisuje linie logów. Nie są bazą danych, a aplikacja nie czyta ich z powrotem. Poza zdarzeniami, nazwami repozytoriów, identyfikatorami uruchomień i błędami zawierają:

- **Żądania:** czas, metoda, żądana ścieżka, status, czas odpowiedzi oraz nagłówki żądania. Nagłówki zawierają adres klienta, user agenta, a na stronie setup ciasteczko `pixsame_setup`. W przypadku obrazu ścieżka zawiera podpisany link. Reverse proxy przed aplikacją zapisuje podobny log dostępu z adresem klienta, pełnym wierszem żądania i user agentem.
- **Strona setup:** login na GitHubie, identyfikator instalacji, login konta, na którym zainstalowano aplikację, oraz nazwy planów Marketplace.
- **Zdarzenia Marketplace:** gdy ktoś kupuje, zmienia lub anuluje plan, aplikacja zapisuje akcję, login, typ i identyfikator konta, nazwę i identyfikator planu, datę wejścia w życie oraz login nadawcy.

Logi są rotowane według rozmiaru, więc stare wpisy są nadpisywane. Dążymy do tego, by przechowywać je nie dłużej niż 14 dni. Zobacz [politykę prywatności](/privacy).

## Wrażliwe zrzuty

Jeśli zrzuty pokazują dane, które nie mogą opuścić własnej infrastruktury:

- Ustawić `images: false`, aby raport zawierał tylko tekst. Aplikacja nadal pobiera artefakt i zapisuje go w cache, ponieważ czyta manifest, a obrazy są jej potrzebne do akceptacji. Po prostu nie udostępnia obrazów.
- Albo [uruchomić własną instancję](/docs/integrations/github-app-self-hosting). Wtedy pliki zostają na własnym serwerze.
