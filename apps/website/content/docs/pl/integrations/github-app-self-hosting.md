---
title: Własny hosting
description: Uruchomienie własnej kopii GitHub App pixsame w Dockerze, rejestracja na GitHubie i ustawienie reverse proxy.
order: 16
reviewed: false
---

# Własny hosting

Hostowana aplikacja jest darmowa. Własną kopię warto uruchomić, gdy pliki muszą zostać we własnej infrastrukturze. Kod jest ten sam. Źródła są w repozytorium [pixsame/github-app](https://github.com/pixsame/github-app).

Potrzebny jest host z Dockerem, publiczny adres HTTPS dla niego i konto na GitHubie do zarejestrowania aplikacji.

## 1. Rejestracja GitHub App

Na GitHubie otworzyć **Settings**, **Developer settings**, **GitHub Apps**, **New GitHub App**. Wpisać:

- **Webhook URL:** `https://<your-host>/api/github/webhooks`
- **Webhook secret:** losowy ciąg co najmniej 16 znaków. Należy go zachować, będzie potrzebny niżej.
- **Permissions:** Actions read, Checks write, Contents write, Pull requests write, Metadata read. Uzasadnienie: [Bezpieczeństwo i uprawnienia](/docs/integrations/github-app-security).
- **Events:** `workflow_run`, `check_run` i `issue_comment`.

Po utworzeniu aplikacji zapisać jej **App ID** i wygenerować **private key** (plik `.pem`). Następnie zainstalować aplikację w swoich repozytoriach.

## 2. Uruchomienie kontenera

Utworzyć plik `.env` i zachować go w tajemnicy:

```bash
APP_ID=123456
PRIVATE_KEY=<the .pem file as base64, on one line>
WEBHOOK_SECRET=<the webhook secret from step 1>
IMAGE_URL_SECRET=<another random string, 16 characters or more>
PUBLIC_URL=https://pixsame.example.com
```

Klucz w base64 można uzyskać poleceniem: `base64 < private-key.pem | tr -d '\n'`. Uruchomienie obrazu:

```bash
docker run -d --name pixsame-github-app --restart unless-stopped \
  --env-file .env \
  -p 127.0.0.1:3100:3100 \
  -v pixsame-github-app-data:/data \
  ghcr.io/pixsame/github-app:main-<commit>
```

Obrazy mają tag `main-` i commit, z którego zostały zbudowane. Można też zbudować własny przez `docker build` z repozytorium. Obraz nasłuchuje na porcie 3100, a cache artefaktów trzyma w `/data`.

W trybie produkcyjnym (`NODE_ENV=production`, ustawia je obraz) serwer nie uruchomi się, gdy brakuje `WEBHOOK_SECRET`, gdy jest to wartość zastępcza albo gdy ma mniej niż 16 znaków. To samo dotyczy `IMAGE_URL_SECRET`. Jeśli zostanie pusty, aplikacja podpisuje linki do obrazów za pomocą `WEBHOOK_SECRET` i wtedy sprawdzany jest ten sekret.

## 3. Reverse proxy

Przed portem 3100 należy ustawić reverse proxy z HTTPS i przekazywać wszystkie ścieżki. GitHub musi mieć dostęp do `/api/github/webhooks`, a przeglądarki i proxy obrazów GitHuba do `/img/`. `GET /healthz` odpowiada `ok` i służy do monitoringu.

Zmienną `TRUST_PROXY_HEADER` należy ustawić na nagłówek, w którym proxy umieszcza adres klienta, na przykład `x-forwarded-for`, ale tylko wtedy, gdy proxy nadpisuje ten nagłówek. Aplikacja bierze z niego ostatni adres. Bez tego wszyscy klienci dzielą jeden limit żądań.

## Ustawienia

Należy ustawić `APP_ID`, `PRIVATE_KEY`, `WEBHOOK_SECRET`, `IMAGE_URL_SECRET` i `PUBLIC_URL`. Przy starcie serwer sprawdza tylko dwa sekrety. Bez `PUBLIC_URL` linki do obrazów wskazują na `localhost`. Pozostałe ustawienia mają wartości domyślne.

| Zmienna                                    | Domyślnie         | Znaczenie                                                                                                    |
| ------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `APP_ID`                                   |                   | ID własnej GitHub App.                                                                                       |
| `PRIVATE_KEY`                              |                   | Klucz prywatny, jako PEM albo base64 z PEM.                                                                  |
| `WEBHOOK_SECRET`                           |                   | Webhook secret aplikacji.                                                                                    |
| `IMAGE_URL_SECRET`                         |                   | Podpisuje linki do obrazów. Na przykład `openssl rand -hex 32`.                                              |
| `PUBLIC_URL`                               |                   | Publiczny origin serwera. Używany w linkach do obrazów.                                                      |
| `CACHE_TTL_HOURS`                          | `24`              | Jak długo artefakt zostaje na dysku.                                                                         |
| `CACHE_MAX_BYTES`                          | 1 GiB             | Limit rozmiaru cache. Najstarsze artefakty są usuwane jako pierwsze.                                         |
| `IMAGE_URL_TTL_HOURS`                      | `336`             | Najdłuższy czas ważności linku do obrazu.                                                                    |
| `MAX_ARTIFACT_BYTES`                       | 256 MiB           | Wszystkie artefakty jednego uruchomienia razem. Nigdy więcej niż połowa `CACHE_MAX_BYTES`.                   |
| `MAX_FILE_BYTES`                           | 16 MiB            | Największy plik pobierany z artefaktu.                                                                       |
| `IMAGE_RATE_LIMIT_PER_MINUTE`              | `120`             | Żądań o obrazy na klienta na minutę. `0` wyłącza limit.                                                      |
| `IMAGE_RATE_LIMIT_BURST`                   | `30`              | Ile żądań o obrazy klient może wysłać naraz.                                                                 |
| `TRUST_PROXY_HEADER`                       |                   | Nagłówek z adresem klienta, zobacz wyżej.                                                                    |
| `MAX_CONCURRENT_DOWNLOADS`                 | `1`               | Liczba jednoczesnych pobrań artefaktów.                                                                      |
| `MAX_DOWNLOAD_QUEUE`                       | `50`              | Żądania o obrazy, które mogą czekać na pobranie, zanim aplikacja odpowie `503`.                              |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |                   | Opcjonalne. Razem włączają stronę `/setup`, zob. [Prywatność i dane](/docs/integrations/github-app-privacy). |
| `PORT`, `HOST`                             | `3100`, `0.0.0.0` | Gdzie nasłuchuje serwer.                                                                                     |
| `LOG_LEVEL`, `LOG_FORMAT`                  | `info`, `json`    | Logowanie. Obraz ustawia format `json`.                                                                      |

## Małe hosty

Aplikacja strumieniuje artefakt na dysk i nigdy nie trzyma go w pamięci, więc zużycie pamięci pozostaje niskie niezależnie od rozmiaru artefaktu. `MAX_CONCURRENT_DOWNLOADS` warto zostawić na 1 lub 2. Wolumen powinien mieć miejsce na `CACHE_MAX_BYTES` plus jeden artefakt.

Aby wyczyścić cache, należy usunąć wolumen lub folder cache. Aplikacja ponownie pobierze z GitHuba to, czego potrzebuje.
