---
title: Fehlerbehebung
description: Lösungen für die häufigen Probleme mit der pixsame GitHub App, anhand ihrer Meldungen.
order: 17
reviewed: false
---

# Fehlerbehebung

## Kein Check und kein Kommentar

Gehen Sie diese Liste durch:

1. Die App ist auf diesem Repository installiert. Prüfen Sie die Installationseinstellungen Ihres Kontos oder Ihrer Organisation.
2. Der Workflow lief bei `pull_request`, `pull_request_target` oder `push` und wurde weder übersprungen noch abgebrochen.
3. Der Lauf gehört zu einem **offenen** Pull Request. Geschlossene und gemergte ignoriert die App.
4. Der Workflow hat ein Artefakt hochgeladen. Siehe [Workflow einrichten](/docs/integrations/github-app-workflow).
5. Alle Screenshots bestanden. Die App postet dann nur den Check und keinen Kommentar, es sei denn, der Pull Request hat schon einen Berichtskommentar. Sehen Sie sich die Checks des Commits an.

## Der Check meldet "No visual regression manifest found"

Der Check ist neutral und nennt in seinem Text einen Grund:

- **Kein Workflow-Artefakt passte.** Ihre Einstellung `artifacts` passt nicht zum Artefaktnamen, oder der Job hat nichts hochgeladen. Ein Artefakt kann auch abgelaufen sein: Prüfen Sie die Aufbewahrungsdauer von Artefakten in Ihrem Repository.
- **Keine Datei passte zu** `manifestGlob`. Das Manifest muss zusammen mit den Bildern hochgeladen werden. Prüfen Sie den `path` des Upload-Schritts.

## "Could not be read"

Der Bericht vermerkt ein Manifest, das sie nicht lesen kann. Die App liest genau eine Formatversion. Aktualisieren Sie das Plugin, das das Manifest schreibt. Ein Manifest im alten Format `version: 1` des früheren Plugins wird nicht gelesen: Wechseln Sie zum `@pixsame`-Plugin.

## Ein Artefakt wurde übersprungen

Der Bericht sagt "over the download budget". Alle Artefakte eines Laufs zusammen dürfen bis zu 256 MiB groß sein. Ein Artefakt, das in den Rest nicht mehr passt, wird übersprungen. Laden Sie nur das Manifest und die Snapshot-Ordner hoch.

## Der Bericht hat keine Bilder

- `images: false` ist in [der Konfiguration](/docs/integrations/github-app-config) gesetzt.
- Die Bilder wurden im Artefakt nicht gefunden. Laden Sie sie im selben Schritt wie das Manifest hoch, damit ihre Position relativ zum Manifest erhalten bleibt.
- Die Konfigurationsdatei ist ungültig. Der Bericht sagt "Config `.github/pixsame.yml` is invalid", und die App hat die Standardwerte verwendet.

## Ein Bild lädt nicht

- **Abgelaufener Link.** Links funktionieren bis zu 14 Tage. Ein Link antwortet mit `401`, wenn er ungültig oder abgelaufen ist. Ein neuer Lauf liefert neue Links.
- **`410` und ein leeres Platzhalterbild.** GitHub hat das Artefakt nicht mehr. Führen Sie den Workflow erneut aus.
- **`429`.** Zu viele Anfragen von einer Adresse in kurzer Zeit. Warten Sie einen Moment.
- **`503`.** Der Server ist mit Downloads beschäftigt. Versuchen Sie es gleich noch einmal.

## Freigabe abgelehnt

Die App antwortet mit dem Grund:

- **Needs write access.** Nur Personen mit Schreibzugriff geben frei.
- **The report is for another commit.** Der Branch hat sich bewegt. Warten Sie auf den Bericht des letzten Laufs.
- **The workflow run was re-run.** Geben Sie über den Bericht des letzten Versuchs frei.
- **There is no report yet.** Warten Sie, bis der Lauf gemeldet ist, oder nutzen Sie **Refresh report** am Check.
- **The artifacts are gone.** Führen Sie den Workflow erneut aus.
- **The pull request is from a fork.** Die App kann nicht in Forks pushen.
- **Nach einem Kommentar passiert nichts.** Der Befehl muss in der ersten nicht leeren Zeile des Kommentars stehen, zum Beispiel `/pixsame approve`.
- **No such screenshot, or the name matches several.** Kopieren Sie den Namen aus dem Bericht. Bei mehreren Zielen verwenden Sie den vollen Namen, zum Beispiel `` `name (linux / chrome)` ``.
- **"Approval failed".** Möglicherweise wurde der Commit nicht erstellt. Nutzen Sie **Refresh report** und versuchen Sie es dann erneut.

## Ein Screenshot wurde nicht freigegeben

Wenn **Approve all** einige Bilder committet und andere nicht, listet die Antwort jedes einzelne mit einem Grund auf:

- eine neue Baseline in einem Ordner ohne Screenshots: Geben Sie sie über den Namen frei, siehe [Prüfen und freigeben](/docs/integrations/github-app-review);
- der Pfad liegt außerhalb von `snapshotDirs`, in einem Punkt-Ordner oder wurde anderweitig abgelehnt: siehe [Sicherheit und Berechtigungen](/docs/integrations/github-app-security);
- die `.actual.png` ist nicht mehr im Artefakt, oder das Bild ist kein gültiges PNG, oder es passt nicht zum Hash im Manifest;
- an der Stelle der Baseline liegt ein Symlink, ein Submodul oder ein Ordner;
- mehr als 200 Screenshots in einer Freigabe;
- bereits freigegeben: Die Baseline hat dieselben Bytes.

## Noch nicht gelöst?

Der Sammel-Check und der Kommentar enden mit dem Build, auf dem die App läuft, zum Beispiel `pixsame · deployed 3bbb4b8`. Der Check "No visual regression manifest found" hat diese Zeile nicht. Geben Sie ihn an, wenn Sie [uns schreiben](/contact) oder ein Issue im [Repository](https://github.com/pixsame/pixsame/issues) eröffnen.
