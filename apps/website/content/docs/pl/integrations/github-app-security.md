---
title: Bezpieczeństwo i uprawnienia
description: Co GitHub App pixsame może robić w repozytorium, po co prosi o każde uprawnienie i jakie kontrole chronią akceptację.
order: 14
reviewed: false
---

# Bezpieczeństwo i uprawnienia

## Uprawnienia

| Uprawnienie   | Dostęp | Po co                                                                   |
| ------------- | ------ | ----------------------------------------------------------------------- |
| Actions       | Read   | Lista i pobieranie artefaktów workflow z uruchomienia.                  |
| Checks        | Write  | Tworzenie check runów wraz z przyciskami.                               |
| Contents      | Write  | Odczyt baseline'ów i commitowanie zaakceptowanych na branch.            |
| Pull requests | Write  | Dodawanie komentarza z raportem i reagowanie na komentarze akceptujące. |
| Metadata      | Read   | Wymagane przez GitHub dla każdej aplikacji.                             |

Aplikacja korzysta ze zdarzeń: `workflow_run`, `check_run` i `issue_comment`.

Aplikacja nie ma dostępu do sekretów i nie uruchamia kodu z repozytorium. Z artefaktu zachowuje wyłącznie pliki `.json` i `.png`, każdy do 16 MiB.

## Kto może akceptować

Wyłącznie osoby z uprawnieniami admin, maintain lub write do repozytorium. Bot nie może akceptować.

## Co może zapisać akceptacja

Artefakt pochodzi z CI, więc każdy, kto może zmienić workflow, kontroluje jego zawartość. Dlatego aplikacja sprawdza każdą akceptację:

- Zapisuje tylko pliki `.png`, i to wyłącznie na ścieżkę baseline'u z manifestu wewnątrz repozytorium.
- Odrzuca ścieżki w folderach zaczynających się od kropki, takich jak `.github/`, w `node_modules`, ze segmentami `..`, z backslashami oraz z nazwami zarezerwowanymi w Windows.
- Odmawia zastąpienia symlinku, submodułu lub folderu.
- Gdy ustawiono `snapshotDirs`, zapisuje tylko poniżej tych folderów.
- Sprawdza, czy obraz jest poprawnym plikiem PNG oraz czy zgadza się z hashem z manifestu, jeśli manifest go zawiera.
- Nowy baseline w folderze bez zrzutów nie wchodzi w skład **Approve all**. Należy go zaakceptować po nazwie.
- Akceptacja jest związana z konkretnym uruchomieniem i commitem z raportu. Jeśli branch się zmienił, aplikacja odmawia.
- Aplikacja nigdy nie robi force-push. Jedna akceptacja to jeden commit z najwyżej 200 obrazami.

Forki: aplikacja nie może pushować do forka, więc tylko raportuje.

## Zgłaszanie problemu

Znaleziono problem z bezpieczeństwem? Zobacz [politykę bezpieczeństwa](https://github.com/pixsame/pixsame/blob/main/SECURITY.md) repozytorium.
