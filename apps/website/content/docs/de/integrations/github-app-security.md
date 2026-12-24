---
title: Sicherheit und Berechtigungen
description: Was die pixsame GitHub App in Ihrem Repository tun kann, warum sie jede Berechtigung braucht und welche Prüfungen eine Freigabe absichern.
order: 14
reviewed: false
---

# Sicherheit und Berechtigungen

## Berechtigungen

| Berechtigung  | Zugriff   | Wozu                                                                   |
| ------------- | --------- | ---------------------------------------------------------------------- |
| Actions       | Lesen     | Die Workflow-Artefakte eines Laufs auflisten und herunterladen.        |
| Checks        | Schreiben | Die Check Runs mit ihren Buttons erstellen.                            |
| Contents      | Schreiben | Die Baselines lesen und freigegebene auf den Branch committen.         |
| Pull requests | Schreiben | Den Berichtskommentar schreiben und auf Freigabe-Kommentare reagieren. |
| Metadata      | Lesen     | Wird von GitHub für jede App verlangt.                                 |

Die App hört auf diese Events: `workflow_run`, `check_run`, `issue_comment` und `pull_request`.

Die App hat keinen Zugriff auf Ihre Secrets und führt Ihren Code nicht aus. Aus einem Artefakt liest sie die PNG- und JSON-Dateien und sonst nichts.

## Wer freigeben darf

Nur Personen mit Admin-, Maintain- oder Schreibzugriff auf das Repository. Ein Bot kann nicht freigeben.

## Was eine Freigabe schreiben darf

Ein Artefakt kommt aus der CI. Wer einen Workflow ändern kann, bestimmt also, was darin steckt. Die App prüft deshalb jede Freigabe:

- Sie schreibt nur `.png`-Dateien, und nur an den Baseline-Pfad des Manifests innerhalb Ihres Repositorys.
- Sie lehnt Pfade ab, die in Punkt-Ordnern wie `.github/` oder in `node_modules` liegen, `..`-Segmente oder Backslashes enthalten oder unter Windows reservierte Namen tragen.
- Sie ersetzt keinen Symlink, kein Submodul und keinen Ordner.
- Ist `snapshotDirs` gesetzt, schreibt sie nur unterhalb dieser Ordner.
- Sie prüft, dass das Bild ein gültiges PNG ist und dass es zum Hash im Manifest passt, wenn das Manifest einen hat.
- Eine neue Baseline in einem Ordner ohne Screenshots gehört nicht zu **Approve all**. Sie geben sie über den Namen frei.
- Die Freigabe ist an den genauen Lauf und Commit des Berichts gebunden. Hat sich der Branch bewegt, lehnt die App ab.
- Die App macht nie einen Force-Push. Eine Freigabe ist ein Commit mit höchstens 200 Bildern.

Forks: Die App kann nicht in einen Fork pushen und berichtet deshalb nur.

## Ein Problem melden

Sie haben ein Sicherheitsproblem gefunden? Lesen Sie die [Security Policy](https://github.com/pixsame/pixsame/blob/main/SECURITY.md) des Repositorys.
