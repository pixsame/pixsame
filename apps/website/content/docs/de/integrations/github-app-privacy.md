---
title: Datenschutz und Daten
description: Was die gehostete pixsame GitHub App speichert, wo und wie lange. Keine Datenbank.
order: 15
reviewed: false
---

# Datenschutz und Daten

Diese Seite beschreibt die gehostete App unter `github.pixsame.com`. Sie folgt dem, was der Code tut. Die [Datenschutzerklärung](/privacy) ist der Rechtstext für pixsame.com und für diese App. Diese Seite nennt die technischen Einzelheiten.

## Was gespeichert wird

- **Keine Datenbank.** Die App führt keine Konten und keinen Verlauf.
- **Artefakt-Dateien auf der Festplatte des Servers.** Nur die Dateien `.json` und `.png` des Artefakts werden aufbewahrt, damit Bildlinks weiter funktionieren und Freigaben die Bilder lesen können. Das Zip wird gelöscht, sobald es entpackt ist.
- **24 Stunden** nach jedem Download und insgesamt höchstens 1 GiB. Ein später geöffneter Link lädt das Artefakt erneut herunter, und die 24 Stunden beginnen von vorn. Ist der Cache voll, gehen die ältesten Artefakte zuerst. Der Cache wird jede Stunde aufgeräumt.
- **Keine Liste, wer ein Bild öffnet.** Die App führt kein eigenes Protokoll und nutzt die Adresse eines Clients nur im Arbeitsspeicher, um die Anfragerate zu begrenzen. Das Anfrage-Log des Servers enthält die Adresse jedoch, siehe Logs unten.
- **Betriebslogs** des Servers: die verarbeiteten Events, Repository-Namen, Run-IDs und Fehler. Sie enthalten keine Bilder. Die Abschnitte unten nennen, was die Setup-Seite und die Marketplace-Events hinzufügen.

## Bildlinks

Die Vorschaubilder im Bericht liefert die App über signierte Links aus, die ablaufen. Die App legt die Gültigkeit fest, höchstens 14 Tage. Sie können sie mit `imageTtlDays` in [der Konfiguration](/docs/integrations/github-app-config) verkürzen.

- Die Links sind **signiert, nicht verschlüsselt**. Sie enthalten die Installations-ID, den Eigentümer, das Repository, die Run-ID, die Artefakt-ID und den Dateipfad, und jeder, der den Link hat, kann das lesen. Die Signatur verhindert nur Änderungen.
- Wer einen Link hat, kann das Bild öffnen, bis er abläuft. Teilen Sie den Pull Request entsprechend.
- Sind die Dateien aus dem Cache verschwunden, funktioniert ein älterer Link trotzdem: Die App lädt das Artefakt erneut von GitHub herunter, solange GitHub es noch aufbewahrt. Die Aufbewahrungsdauer von Artefakten stellen Sie in Ihrem Repository ein. Danach antwortet der Link mit `410` und einem Platzhalterbild.
- GitHub zeigt die Bilder über seinen eigenen Bild-Proxy, der für eigene Zwecke eine Kopie behalten kann. Die App kann diese Kopie nicht löschen, und ein abgelaufener Link entfernt sie nicht.

## Was die App auf GitHub liest und schreibt

- Sie liest die Artefakte der Läufe, zu denen sie berichtet, den Pull Request, `.github/pixsame.yml` (aus dem Repository oder aus dem Repository `.github` der Organisation) und ob eine Person, die freigibt, Schreibzugriff hat.
- Sie schreibt Check Runs, einen Kommentar pro Pull Request, Reaktionen und den Freigabe-Commit. Autor dieses Commits ist die Person, die freigegeben hat, mit ihrem GitHub-Namen und ihrer No-Reply-Adresse.

Die vollständige Liste der Berechtigungen steht unter [Sicherheit und Berechtigungen](/docs/integrations/github-app-security).

## Setup-Seite

Nach der Installation der App kann GitHub Sie auf dem Server der App zu `/setup` weiterleiten. Diese Seite ist nur aktiv, wenn der Server eine GitHub-Client-ID und ein Client-Secret hat. Sie bestätigt, dass die Installation Ihnen gehört:

- Sie melden sich bei GitHub an (OAuth). Die App setzt ein Cookie namens `pixsame_setup`, das 10 Minuten gilt und einen zufälligen State-Wert sowie die Installations-ID enthält.
- Die App nutzt Ihr Nutzer-Token für drei Aufrufe an GitHub: `/user`, `/user/installations` und `/user/marketplace_purchases`. Danach widerruft sie das Token. Das Token wird nicht gespeichert.
- Die Seite zeigt Ihren Login, das Konto, auf dem die App installiert ist, und den Marketplace-Plan, falls es einen gibt.

## Logs

Der Server schreibt Logzeilen. Sie sind keine Datenbank, und die App liest sie nicht zurück. Neben den Events, Repository-Namen, Run-IDs und Fehlern enthalten sie:

- **Anfragen:** Zeit, Methode, angefragter Pfad, Status, Antwortzeit und die Request-Header. Die Header enthalten die Client-Adresse, den User-Agent und auf der Setup-Seite das Cookie `pixsame_setup`. Bei einem Bild enthält der Pfad den signierten Link. Der Reverse-Proxy vor der App schreibt ein ähnliches Zugriffslog mit Client-Adresse, vollständiger Anfragezeile und User-Agent.
- **Setup-Seite:** Ihren GitHub-Login, die Installations-ID, den Login des Kontos, auf dem die App installiert ist, und die Namen der Marketplace-Pläne.
- **Marketplace-Events:** Wenn jemand einen Plan kauft, ändert oder kündigt, protokolliert die App die Aktion, Login, Typ und ID des Kontos, Name und ID des Plans, das Datum des Inkrafttretens und den Login des Absenders.

Logs werden nach Größe rotiert, ältere Zeilen werden also überschrieben. Wir streben an, sie höchstens 14 Tage aufzubewahren. Siehe [Datenschutzerklärung](/privacy).

## Sensible Screenshots

Wenn Ihre Screenshots Daten zeigen, die Ihre eigene Infrastruktur nicht verlassen dürfen:

- Setzen Sie `images: false` für einen rein textbasierten Bericht. Die App lädt das Artefakt trotzdem herunter und legt es im Cache ab, weil sie das Manifest liest und die Bilder für eine Freigabe braucht. Sie liefert nur keine Bilder aus.
- Oder [betreiben Sie eine eigene Instanz](/docs/integrations/github-app-self-hosting). Dann bleiben die Dateien auf Ihrem eigenen Server.
