---
title: Rozwiązywanie problemów
description: Rozwiązania typowych problemów z GitHub App pixsame, na podstawie komunikatów, które publikuje.
order: 17
reviewed: false
---

# Rozwiązywanie problemów

## Brak checka i komentarza

Należy przejść przez tę listę:

1. Aplikacja jest zainstalowana w tym repozytorium. Sprawdzić ustawienia instalacji konta lub organizacji.
2. Workflow uruchomił się na `pull_request`, `pull_request_target` lub `push` i nie został pominięty ani anulowany.
3. Uruchomienie należy do **otwartego** pull requesta. Aplikacja ignoruje zamknięte i zmergowane.
4. Workflow przesłał artefakt. Zobacz [Konfiguracja workflow](/docs/integrations/github-app-workflow).
5. Wszystkie zrzuty przeszły. Aplikacja dodaje wtedy sam check i nie dodaje komentarza, chyba że pull request ma już komentarz z raportem. Należy sprawdzić checki commita.

## Check pokazuje "No visual regression manifest found"

Check ma status neutralny, a w treści podaje przyczynę:

- **Żaden artefakt workflow nie pasował.** Ustawienie `artifacts` nie pasuje do nazwy artefaktu albo job nic nie przesłał. Artefakt mógł też wygasnąć: należy sprawdzić okres przechowywania artefaktów w repozytorium.
- **Żaden plik nie pasował do** `manifestGlob`. Manifest musi być przesłany razem z obrazami. Należy sprawdzić `path` w kroku przesyłania.

## "Could not be read"

Raport informuje o manifeście, którego nie da się odczytać. Aplikacja czyta dokładnie jedną wersję formatu. Należy zaktualizować plugin, który zapisuje manifest. Manifest w starym formacie `version: 1` z wcześniejszego pluginu nie jest odczytywany: trzeba przejść na plugin `@pixsame`.

## Artefakt został pominięty

Raport mówi "over the download budget". Wszystkie artefakty jednego uruchomienia razem mogą mieć do 256 MiB. Artefakt, który nie mieści się w pozostałym limicie, jest pomijany. Należy przesyłać tylko manifest i foldery ze snapshotami.

## Raport nie ma obrazów

- W [konfiguracji](/docs/integrations/github-app-config) ustawiono `images: false`.
- Nie znaleziono obrazów w artefakcie. Należy je przesłać w tym samym kroku co manifest, aby zachować ich położenie względem manifestu.
- Plik konfiguracji jest nieprawidłowy. Raport mówi "Config `.github/pixsame.yml` is invalid", a aplikacja użyła wartości domyślnych.

## Obraz się nie ładuje

- **Wygasły link.** Linki działają do 14 dni. Link odpowiada kodem `401`, gdy jest nieprawidłowy lub wygasł. Nowe uruchomienie daje nowe linki.
- **`410` i pusty obraz zastępczy.** GitHub nie ma już artefaktu. Należy uruchomić workflow ponownie.
- **`429`.** Za dużo żądań z jednego adresu w krótkim czasie. Należy chwilę poczekać.
- **`503`.** Serwer jest zajęty pobieraniem. Należy spróbować ponownie za chwilę.

## Akceptacja odrzucona

Aplikacja odpowiada, podając przyczynę:

- **Needs write access.** Akceptować mogą tylko osoby z uprawnieniami do zapisu.
- **The report is for another commit.** Branch się zmienił. Należy poczekać na raport z najnowszego uruchomienia.
- **The workflow run was re-run.** Akceptować należy z raportu najnowszej próby.
- **There is no report yet.** Należy poczekać, aż uruchomienie zostanie zaraportowane, albo użyć **Refresh report** na checku.
- **The artifacts are gone.** Należy uruchomić workflow ponownie.
- **The pull request is from a fork.** Aplikacja nie może pushować do forków.
- **Po komentarzu nic się nie dzieje.** Polecenie musi być w pierwszej niepustej linii komentarza, na przykład `/pixsame approve`.
- **No such screenshot, or the name matches several.** Nazwę należy skopiować z raportu. Dla kilku celów trzeba użyć pełnej nazwy, na przykład `` `name (linux / chrome)` ``.
- **"Approval failed".** Commit mógł nie zostać utworzony. Należy użyć **Refresh report**, a potem spróbować ponownie.

## Jeden zrzut nie został zaakceptowany

Gdy **Approve all** zapisuje w commicie część obrazów, a część nie, odpowiedź wymienia każdy z nich wraz z przyczyną:

- nowy baseline w folderze bez zrzutów: należy go zaakceptować po nazwie, zobacz [Przegląd i akceptacja](/docs/integrations/github-app-review);
- ścieżka jest poza `snapshotDirs`, w folderze zaczynającym się od kropki albo została odrzucona z innego powodu: zobacz [Bezpieczeństwo i uprawnienia](/docs/integrations/github-app-security);
- pliku `.actual.png` nie ma już w artefakcie, obraz nie jest poprawnym PNG albo nie zgadza się z hashem z manifestu;
- w miejscu baseline'u jest symlink, submoduł lub folder;
- więcej niż 200 zrzutów w jednej akceptacji;
- już zaakceptowane: baseline ma te same bajty.

## Nadal bez rozwiązania?

Check zbiorczy i komentarz kończą się wersją, na której działa aplikacja, na przykład `pixsame · deployed 3bbb4b8`. Check "No visual regression manifest found" nie ma takiej linii. Należy ją podać, [pisząc do nas](/contact) albo zgłaszając issue w [repozytorium](https://github.com/pixsame/pixsame/issues).
