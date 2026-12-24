---
title: Datenschutz und Daten
description: Was die gehostete pixsame GitHub App speichert, wo und wie lange. Keine Datenbank.
order: 15
reviewed: false
---

# Datenschutz und Daten

Diese Seite beschreibt die gehostete App unter `github.pixsame.com`. Sie folgt dem, was der Code tut. Die [Datenschutzerklärung](/privacy) gilt für pixsame.com.

## Was gespeichert wird

- **Keine Datenbank.** Die App führt keine Konten und keinen Verlauf.
- **Artefakt-Dateien auf der Festplatte des Servers.** Nur die PNG- und JSON-Dateien des Artefakts werden aufbewahrt, damit Bildlinks weiter funktionieren und Freigaben die Bilder lesen können. Das Zip wird gelöscht, sobald es entpackt ist.
- **24 Stunden** nach dem Download und insgesamt höchstens 1 GiB. Ist der Cache voll, gehen die ältesten Artefakte zuerst. Der Cache wird jede Stunde aufgeräumt.
- **Sonst nichts.** Die App protokolliert nicht, wer ein Bild öffnet. Die Adresse eines Clients nutzt sie nur, um die Anfragerate zu begrenzen, im Arbeitsspeicher.
- **Betriebslogs** des Servers: die verarbeiteten Events, Repository-Namen, Run-IDs und Fehler. Sie enthalten keine Bilder.

## Bildlinks

Die Vorschaubilder im Bericht liefert die App über signierte Links aus, die ablaufen. Die App legt die Gültigkeit fest, höchstens 14 Tage. Sie können sie mit `imageTtlDays` in [der Konfiguration](/docs/integrations/github-app-config) verkürzen.

- Die Links sind **signiert, nicht verschlüsselt**. Sie enthalten die Installations-ID, den Eigentümer, das Repository, die Run-ID, die Artefakt-ID und den Dateipfad, und jeder, der den Link hat, kann das lesen. Die Signatur verhindert nur Änderungen.
- Wer einen Link hat, kann das Bild öffnen, bis er abläuft. Teilen Sie den Pull Request entsprechend.
- Sind die Dateien aus dem Cache verschwunden, funktioniert ein älterer Link trotzdem: Die App lädt das Artefakt erneut von GitHub herunter, solange GitHub es noch aufbewahrt. Die Aufbewahrungsdauer von Artefakten stellen Sie in Ihrem Repository ein. Danach antwortet der Link mit `410` und einem Platzhalterbild.
- GitHub zeigt die Bilder über seinen eigenen Bild-Proxy, der für eigene Zwecke eine Kopie behalten kann. Die App kann diese Kopie nicht löschen, und ein abgelaufener Link entfernt sie nicht.

## Was die App auf GitHub liest und schreibt

- Sie liest die Artefakte der Läufe, zu denen sie berichtet, den Pull Request, `.github/pixsame.yml` und ob eine Person, die freigibt, Schreibzugriff hat.
- Sie schreibt Check Runs, einen Kommentar pro Pull Request, Reaktionen und den Freigabe-Commit. Autor dieses Commits ist die Person, die freigegeben hat, mit ihrem GitHub-Namen und ihrer No-Reply-Adresse.

Die vollständige Liste der Berechtigungen steht unter [Sicherheit und Berechtigungen](/docs/integrations/github-app-security).

## Sensible Screenshots

Wenn Ihre Screenshots Daten zeigen, die Ihre eigene Infrastruktur nicht verlassen dürfen:

- Setzen Sie `images: false` für einen rein textbasierten Bericht. Die App lädt das Artefakt trotzdem herunter und legt es im Cache ab, weil sie das Manifest liest und die Bilder für eine Freigabe braucht. Sie liefert nur keine Bilder aus.
- Oder [betreiben Sie eine eigene Instanz](/docs/integrations/github-app-self-hosting). Dann bleiben die Dateien auf Ihrem eigenen Server.
