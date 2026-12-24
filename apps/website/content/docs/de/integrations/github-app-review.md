---
title: Prüfen und freigeben
description: Geänderte Screenshots im Pull Request per Button oder Kommentar freigeben, und was die App prüft, bevor sie committet.
order: 13
reviewed: false
---

# Prüfen und freigeben

Freigeben heißt: Der neue Screenshot ist korrekt, er wird zur Baseline. Die App kopiert das Bild `.actual.png` des Laufs über die Baseline-Datei und committet es auf den Branch des Pull Requests. Es wird nichts neu gerendert. Das Bild, das Sie gesehen haben, ist das Bild, das in Git landet.

## Mit einem Button

- Der Check `pixsame` hat **Approve all** und **Refresh report**.
- Jeder fehlgeschlagene Screenshot hat einen eigenen Check, `pixsame: <screenshot>`, mit **Approve**. Diese Checks gibt es für bis zu `perImageChecks` Screenshots, standardmäßig 10.

## Mit einem Kommentar

Kommentieren Sie im Pull Request. Der Befehl muss in der ersten nicht leeren Zeile des Kommentars stehen:

```text
/pixsame approve
```

Das gibt alles frei, was eine Prüfung braucht. Um nur einige freizugeben, fügen Sie deren Namen in Backticks hinzu, so wie sie im Bericht stehen:

```text
/pixsame approve `home page renders_#0` `nav_#0`
```

Wenn ein Name für mehrere Ziele existiert, ergänzen Sie das Ziel: `` `name (linux / chrome)` ``. `/approve-visuals` funktioniert ebenfalls, ebenso das Kommando, das Sie als `commentCommand` gesetzt haben.

Die App reagiert mit 👀, wenn sie startet, mit 🚀, wenn sie committet hat, und mit 😕, wenn sie es nicht konnte. Den Grund nennt sie in einer Antwort.

## Was danach passiert

Die App macht einen Commit auf dem Branch mit allen freigegebenen Bildern. Autor ist die Person, die freigegeben hat. Der Commit startet Ihren Workflow erneut, und der nächste Bericht zeigt das Ergebnis. Ein Screenshot, der bereits dieselben Bytes wie die Baseline hat, wird übersprungen, ein zweiter Klick bewirkt also nichts.

## Wer freigeben darf

Nur Personen mit Schreibzugriff auf das Repository. Bots können es nicht. Siehe [Sicherheit und Berechtigungen](/docs/integrations/github-app-security).

## Wenn die App ablehnt

- **Der Branch hat sich bewegt.** Ein Bericht gehört zu einem Lauf und einem Commit. Wenn neue Commits eintreffen, warten Sie auf den neuen Bericht. Dasselbe gilt für einen erneuten Lauf des Workflows: Geben Sie über den Bericht des letzten Versuchs frei.
- **Ein Fork.** Die App berichtet zu Pull Requests aus Forks, kann aber nicht dorthin pushen. Kopieren Sie die `.actual.png`-Dateien selbst über die Baselines.
- **Ein geschlossener Pull Request.** Es gibt nichts freizugeben.
- **Eine neue Baseline in einem neuen Ordner.** Eine neue Baseline in einem Ordner, der noch keine `.png` enthält, wird bei **Approve all** und bei einem einfachen `/pixsame approve` ausgelassen. Der Bericht markiert sie. Prüfen Sie den Pfad und geben Sie sie dann über den Namen oder mit ihrem eigenen Button frei. Ordner in `snapshotDirs` zählen nicht als neu.
- **Zu viele auf einmal.** Eine Freigabe nimmt bis zu 200 Screenshots auf. Geben Sie den Rest über den Namen frei.

Weitere Fälle stehen unter [Fehlerbehebung](/docs/integrations/github-app-troubleshooting).
