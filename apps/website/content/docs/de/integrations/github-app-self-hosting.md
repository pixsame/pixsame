---
title: Self-Hosting
description: Betreiben Sie Ihre eigene Kopie der pixsame GitHub App mit Docker, registrieren Sie sie bei GitHub und stellen Sie sie hinter einen Reverse Proxy.
order: 16
reviewed: false
---

# Self-Hosting

Die gehostete App ist kostenlos. Betreiben Sie eine eigene Kopie, wenn die Dateien auf Ihrer Infrastruktur bleiben müssen. Es ist derselbe Code. Der Quelltext liegt im Repository [pixsame/github-app](https://github.com/pixsame/github-app).

Sie brauchen einen Host mit Docker, eine öffentliche HTTPS-Adresse dafür und ein GitHub-Konto, um die App zu registrieren.

## 1. Die GitHub App registrieren

Öffnen Sie auf GitHub **Settings**, **Developer settings**, **GitHub Apps**, **New GitHub App**. Tragen Sie ein:

- **Webhook URL:** `https://<your-host>/api/github/webhooks`
- **Webhook secret:** eine Zufallszeichenfolge mit mindestens 16 Zeichen. Bewahren Sie sie auf, Sie brauchen sie unten.
- **Permissions:** Actions read, Checks write, Contents write, Pull requests write, Metadata read. Warum: [Sicherheit und Berechtigungen](/docs/integrations/github-app-security).
- **Events:** `workflow_run`, `check_run` und `issue_comment`.

Erstellen Sie die App, notieren Sie ihre **App ID** und erzeugen Sie einen **private key** (eine `.pem`-Datei). Installieren Sie die App dann auf Ihren Repositories.

## 2. Den Container starten

Legen Sie eine `.env`-Datei an und halten Sie sie geheim:

```bash
APP_ID=123456
PRIVATE_KEY=<the .pem file as base64, on one line>
WEBHOOK_SECRET=<the webhook secret from step 1>
IMAGE_URL_SECRET=<another random string, 16 characters or more>
PUBLIC_URL=https://pixsame.example.com
```

Das Base64 eines Schlüssels erhalten Sie so: `base64 < private-key.pem | tr -d '\n'`. Starten Sie das Image:

```bash
docker run -d --name pixsame-github-app --restart unless-stopped \
  --env-file .env \
  -p 127.0.0.1:3100:3100 \
  -v pixsame-github-app-data:/data \
  ghcr.io/pixsame/github-app:main-<commit>
```

Die Images tragen den Tag `main-` und den Commit, aus dem sie gebaut wurden. Oder bauen Sie ein eigenes mit `docker build` aus dem Repository. Das Image lauscht auf Port 3100 und legt den Artefakt-Cache in `/data` ab.

In Produktion (`NODE_ENV=production`, das Image setzt es) startet der Server nicht, wenn `WEBHOOK_SECRET` fehlt, ein Platzhalter ist oder kürzer als 16 Zeichen. Dasselbe gilt für `IMAGE_URL_SECRET`. Lassen Sie es leer, signiert die App Bildlinks mit `WEBHOOK_SECRET`, und dann wird dieses geprüft.

## 3. Reverse Proxy

Stellen Sie einen Reverse Proxy mit HTTPS vor Port 3100 und leiten Sie jeden Pfad weiter. GitHub muss `/api/github/webhooks` erreichen, und Browser sowie der Bild-Proxy von GitHub müssen `/img/` erreichen. `GET /healthz` antwortet mit `ok` und ist für Ihr Monitoring gedacht.

Setzen Sie `TRUST_PROXY_HEADER` auf den Header, in den der Proxy die Client-Adresse schreibt, zum Beispiel `x-forwarded-for`, aber nur, wenn der Proxy diesen Header überschreibt. Die App nimmt die letzte Adresse darin. Ohne ihn teilen sich alle Clients einen Rate-Limit-Bucket.

## Einstellungen

Setzen Sie `APP_ID`, `PRIVATE_KEY`, `WEBHOOK_SECRET`, `IMAGE_URL_SECRET` und `PUBLIC_URL`. Der Server prüft beim Start nur die beiden Secrets. Ohne `PUBLIC_URL` zeigen Bildlinks auf `localhost`. Die übrigen Einstellungen haben Standardwerte.

| Variable                                   | Standard          | Bedeutung                                                                                                                       |
| ------------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `APP_ID`                                   |                   | ID Ihrer GitHub App.                                                                                                            |
| `PRIVATE_KEY`                              |                   | Privater Schlüssel, als PEM oder als Base64 des PEM.                                                                            |
| `WEBHOOK_SECRET`                           |                   | Webhook-Secret der App.                                                                                                         |
| `IMAGE_URL_SECRET`                         |                   | Signiert die Bildlinks. Zum Beispiel `openssl rand -hex 32`.                                                                    |
| `PUBLIC_URL`                               |                   | Öffentlicher Origin Ihres Servers. Wird in Bildlinks verwendet.                                                                 |
| `CACHE_TTL_HOURS`                          | `24`              | Wie lange ein Artefakt auf der Festplatte bleibt.                                                                               |
| `CACHE_MAX_BYTES`                          | 1 GiB             | Größenlimit des Caches. Die ältesten Artefakte gehen zuerst.                                                                    |
| `IMAGE_URL_TTL_HOURS`                      | `336`             | Längste Gültigkeit eines Bildlinks.                                                                                             |
| `MAX_ARTIFACT_BYTES`                       | 256 MiB           | Alle Artefakte eines Laufs zusammen. Nie mehr als die Hälfte von `CACHE_MAX_BYTES`.                                             |
| `MAX_FILE_BYTES`                           | 16 MiB            | Größte Datei, die aus einem Artefakt übernommen wird.                                                                           |
| `IMAGE_RATE_LIMIT_PER_MINUTE`              | `120`             | Bildanfragen pro Client und Minute. `0` schaltet das Limit aus.                                                                 |
| `IMAGE_RATE_LIMIT_BURST`                   | `30`              | Bildanfragen, die ein Client auf einmal stellen darf.                                                                           |
| `TRUST_PROXY_HEADER`                       |                   | Header mit der Client-Adresse, siehe oben.                                                                                      |
| `MAX_CONCURRENT_DOWNLOADS`                 | `1`               | Artefakt-Downloads gleichzeitig.                                                                                                |
| `MAX_DOWNLOAD_QUEUE`                       | `50`              | Bildanfragen, die auf einen Download warten dürfen, bevor die App `503` sendet.                                                 |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |                   | Optional. Beide zusammen schalten die Seite `/setup` ein, siehe [Datenschutz und Daten](/docs/integrations/github-app-privacy). |
| `PORT`, `HOST`                             | `3100`, `0.0.0.0` | Wo der Server lauscht.                                                                                                          |
| `LOG_LEVEL`, `LOG_FORMAT`                  | `info`, `json`    | Logging. Das Image setzt das Format auf `json`.                                                                                 |

## Kleine Hosts

Die App streamt ein Artefakt auf die Festplatte und hält es nie im Arbeitsspeicher, der Speicherbedarf bleibt also unabhängig von der Artefaktgröße gering. Lassen Sie `MAX_CONCURRENT_DOWNLOADS` bei 1 oder 2. Geben Sie dem Volume Platz für `CACHE_MAX_BYTES` plus ein Artefakt.

Um den Cache zu leeren, entfernen Sie das Volume oder den Cache-Ordner. Die App lädt, was sie braucht, erneut von GitHub herunter.
