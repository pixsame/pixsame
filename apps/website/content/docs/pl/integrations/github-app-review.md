---
title: Przegląd i akceptacja
description: Akceptowanie zmienionych zrzutów w pull requeście przyciskiem lub komentarzem oraz to, co aplikacja sprawdza przed commitem.
order: 13
reviewed: false
---

# Przegląd i akceptacja

Akceptacja oznacza: nowy zrzut jest poprawny, niech stanie się baseline'em. Aplikacja kopiuje obraz `.actual.png` z uruchomienia na plik baseline i zapisuje go w commicie na branchu pull requesta. Nic nie jest renderowane ponownie. Do gita trafia dokładnie ten obraz, który był widoczny w raporcie.

## Przyciskiem

- Check `pixsame` ma przyciski **Approve all** i **Refresh report**.
- Każdy zrzut, który nie przeszedł, ma własny check `pixsame: <screenshot>` z przyciskiem **Approve**. Takie checki powstają dla maksymalnie `perImageChecks` zrzutów, domyślnie 10.

## Komentarzem

Komentarz w pull requeście. Polecenie musi być w pierwszej niepustej linii komentarza:

```text
/pixsame approve
```

Zatwierdza wszystko, co wymaga przeglądu. Aby zatwierdzić wybrane zrzuty, należy dopisać ich nazwy w backtickach, tak jak w raporcie:

```text
/pixsame approve `home page renders_#0` `nav_#0`
```

Gdy jedna nazwa występuje dla kilku celów, trzeba dodać cel: `` `name (linux / chrome)` ``. Działa także `/approve-visuals` oraz polecenie ustawione jako `commentCommand`.

Aplikacja reaguje emoji 👀 na początku, 🚀 po zapisaniu commita i 😕, gdy się nie udało. W odpowiedzi podaje przyczynę.

## Co dzieje się dalej

Aplikacja tworzy na branchu jeden commit ze wszystkimi zaakceptowanymi obrazami. Jego autorem jest osoba, która zaakceptowała zmianę. Commit ponownie uruchamia workflow, a następny raport pokazuje wynik. Zrzut, który ma już te same bajty co baseline, jest pomijany, więc drugie kliknięcie niczego nie zmienia.

## Kto może akceptować

Wyłącznie osoby z uprawnieniami do zapisu w repozytorium. Boty nie mogą. Zobacz [Bezpieczeństwo i uprawnienia](/docs/integrations/github-app-security).

## Kiedy aplikacja odmawia

- **Branch się zmienił.** Raport dotyczy jednego uruchomienia i jednego commita. Gdy pojawią się nowe commity, należy poczekać na nowy raport. To samo dotyczy ponownego uruchomienia workflow: akceptować należy z raportu najnowszej próby.
- **Fork.** Aplikacja raportuje w pull requestach z forków, ale nie może do nich pushować. Pliki `.actual.png` trzeba skopiować na baseline'y ręcznie.
- **Zamknięty pull request.** Nie ma czego akceptować.
- **Nowy baseline w nowym folderze.** Nowy baseline w folderze, w którym nie ma jeszcze żadnego pliku `.png`, nie wchodzi w skład **Approve all** ani samego `/pixsame approve`. Raport go oznacza. Należy sprawdzić ścieżkę, a potem zaakceptować go po nazwie albo jego własnym przyciskiem. Foldery z `snapshotDirs` nie są uznawane za nowe.
- **Za dużo naraz.** Jedna akceptacja obejmuje do 200 zrzutów. Resztę należy zaakceptować po nazwie.

Więcej przypadków w [Rozwiązywanie problemów](/docs/integrations/github-app-troubleshooting).
