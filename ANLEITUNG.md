# HIVE · Pit Stop – Anleitung

[English](README.md) · [Mit Hermes einrichten](#building-hive-agent) · [Beispieldaten](example.json)

Ein bis sieben Agenten, Skripte oder Aufgaben teilen sich eine Lounge. Sobald jemand arbeitet, erscheint ein Büro mit Projektname und eigenem Weg. Ein Klick zeigt den gemeldeten Schritt. Wenn die Arbeit endet, kehrt die Figur in den Pit Stop zurück.

![Pit Stop mit zwei aktiven Büros](docs/daf_tools-overview.png)

## Ohne Installation ausprobieren

1. Auf GitHub **Code → Download ZIP** wählen. Das ZIP vollständig entpacken.
2. **`index.html`** im Browser öffnen und oben auf **DE** klicken. `art/`, `app.js`, `extras.js`, `bar.js`, `gestures.js` und `style.css` müssen im selben Ordner bleiben. Die Demo läuft offline.
3. Mit **+** und **−** Büros öffnen und schließen. **Zurück** bringt alle in die Lounge. **Unteragent** zeigt einen Helferraum, **Pause** hält Sprechblasen, Gesten und Aktualisierung an. Ein Klick auf Büro oder Name öffnet die Details. **Esc** schließt sie.

Die Demo nutzt erfundene Namen und Aufträge. Sie startet keine KI und steuert keine Programme.

| Pause | Sieben Büros |
| --- | --- |
| ![Alle im Pit Stop](docs/daf_tools-lounge.png) | ![Alle bei der Arbeit](docs/daf_tools-team.png) |

## Was die Räume zeigen

- **Unteragenten bekommen einen eigenen Raum.** Sie laufen aus dem Büro ihres Auftraggebers los und gehen danach wieder. Dafür braucht die Zeile das Feld `parent` mit dem Namen des Auftraggebers.
- **Blockierte Arbeit hält den Raum offen.** Mit `blocked` größer als 0 bleibt das Büro auch bei `idle` stehen, bis eine frische Meldung 0 nennt. Fehlende Daten zeigen **KEINE DATEN** und gelten nie als erledigt.
- **Sprechblasen** wiederholen nur die öffentlichen Angaben: Schritt, Projekt, Zahl der Blockaden. In der Demo steht „Demo“ davor.
- **Lichter und kleine Gesten** sind Dekoration. Sie ruhen bei **Pause**, im verdeckten Tab und bei reduzierter Bewegung.
- **Der Monitor in der Bar spielt Musik.** Anklicken, YouTube-Link einfügen, Abspielen drücken. Ein weiterer Klick auf den Monitor verkleinert den Player an die Wand, das Lied läuft weiter. Ton, Lautstärke und Links merkt sich nur dieser Browser. Vor Abspielen oder Einschalten verbindet sich nichts mit YouTube, **Ausschalten** entfernt den Player. Bei direkt von der Platte geöffneter Seite lehnt YouTube die Wiedergabe ab; nutze dafür den lokalen Server.

## Building HIVE Agent

Der optionale **Einrichtungsassistent für Hermes** stellt eine Frage nach der anderen. Er hilft bei Fehlern und fragt zum Schluss nach, ob du das Ergebnis im Browser siehst. Du entscheidest, ob du die **Demo**, **einzelne Meldungen von Hermes** oder **Live-Daten deines eigenen Programms** sehen willst. Ohne Hermes funktioniert der Betrachter weiterhin wie bisher.

Mit Hermes ab 1.1.0 und Git: Lies zuerst die [Aufgaben des Assistenten](SOUL.md) und den [Paketinhalt](distribution.yaml). Führe die Befehle einzeln aus. Bestätige die Installation und wähle dein Modell im eigenen Terminal. Nur der Chat verwendet deinen Modellanbieter, nicht die Anzeige.

```sh
hermes profile install github.com/florianhahaa-afk/hive-pitstop
hermes -p building-hive-agent model
hermes -p building-hive-agent chat
```

Schreib im Chat: **„Richte HIVE Schritt für Schritt mit mir ein.“** Das Profil enthält die Anzeige bereits. Es erstellt keine weiteren Agenten und startet keine Überwachung. Ist das Profil schon installiert, öffne einfach wieder den Chat.

**Du hast Hermes und das entpackte ZIP schon?** Öffne den Ordner in deinem bestehenden Hermes-Chat und schreib: „Lies SOUL.md in diesem Ordner und richte HIVE Schritt für Schritt mit mir ein.“ Dafür brauchst du kein zusätzliches Profil.

<details>
<summary>Live-Anzeige prüfen, stoppen und wieder starten</summary>

Nutze den entpackten Ordner oder den Profilpfad aus `hermes profile show building-hive-agent`. Für Live brauchst du Python ab 3.10, je nach System `python3` oder `py -3` statt `python`.

```sh
python building_hive.py doctor
python building_hive.py serve
```

Lass das Terminal offen. Öffne `http://127.0.0.1:8765/#live` auf demselben Rechner. Probiere im zweiten Terminal im selben Ordner eine Testmeldung mit einem öffentlichen Kürzel:

```sh
python building_hive.py report --member Builder qa Setup test
python building_hive.py check
```

Jetzt sollten **LIVE** und das Büro von Builder erscheinen. Wiederhole die Meldung mit `idle` statt `test` für die Rückkehr zur Lounge. Jede Meldung ersetzt `local/hive-report.json` vollständig. Für bis zu sieben Mitglieder wiederholst du `--member NAME RAUM PROJEKT SCHRITT` im selben Befehl. **KEINE DATEN nach 30 Sekunden** bedeutet: keine neue Meldung, nicht Pause. Hermes sendet nur einzelne Meldungen und erkennt laufende Agenten nicht automatisch. Die letzte Datei bleibt auf dem Rechner.

Für ein vorhandenes Programm hängst du stattdessen an **beide** Befehle `serve` und `check` die Option `--source "board.local.json"` mit deinem eigenen Dateipfad an. Nutze dafür nicht `report`. Prüfe, ob eine echte Änderung aus deinem Programm im Browser ankommt. `doctor` nutzt eine temporäre Testanzeige. `check` vergleicht Dateien und aktuellen Status mit dem laufenden Server, nicht mit dem Bild im Browser. **Strg+C** beendet den Server. Zum Neustart denselben `serve`-Befehl wiederholen.

</details>

## Eigene Daten lokal anzeigen

Optional: Python ab 3.10, keine Zusatzpakete. HIVE erkennt Programme nicht automatisch. Eine Anwendung deiner Wahl muss eine eigene kleine Statusdatei schreiben. Zum Ausprobieren:

1. `example.json` im entpackten Ordner **kopieren** und die Kopie `board.local.json` nennen. Für den Dauerbetrieb eine Datei außerhalb des Repositorys verwenden.
2. Im selben Ordner ein Terminal öffnen und den Server starten:

```sh
python server.py board.local.json
```

Unter Windows ggf. `py -3` statt `python`, unter Linux und macOS ggf. `python3`. Für die dauerhafte Nutzung den Pfad zur eigenen Statusdatei statt `board.local.json` übergeben.

3. Diese Adresse in einem neuen Tab öffnen:

```text
http://127.0.0.1:8765/#live
```

4. In der Kopie z. B. `test` durch `idle` ersetzen und speichern. Die Anzeige aktualisiert sich etwa alle zwei Sekunden. **KEINE DATEN** nach 30 Sekunden ohne neue Meldung ist beabsichtigt. Erneut speichern, um die Ansicht zu aktualisieren. Mit **Strg+C** den Server beenden.

Nur der Start mit `#live` an dieser Adresse aktiviert die Live-Ansicht. Beim Wechsel die Seite neu laden. Die Themen Kanban und Vault sind Bürodesigns, keine Verbindung zu echten Karten oder Notizen.

## Datenformat

```json
[
  {"name":"daf_tools", "room":"code", "project":"Lunar Atlas", "step":"test"},
  {"name":"Kite", "room":"kanban", "project":"Mission Board", "step":"idle"}
]
```

UTF-8, maximal 16 KiB, eine Liste mit 1–7 Einträgen. Pro Eintrag genau diese vier Felder:

| Feld | Inhalt |
| --- | --- |
| `name` | Eindeutiger Anzeigename, Groß- und Kleinschreibung zählen nicht. |
| `project` | Öffentlicher Projektalias. Für beide Namen: 1–32 Zeichen, Beginn mit ASCII-Buchstabe oder Ziffer, danach auch Leerzeichen, `-` oder `_`, kein Leerzeichen am Ende. |
| `room` | `code`, `research`, `lead`, `write`, `qa`, `kanban` oder `vault` |
| `step` | `idle` für Pause. Für Arbeit: `read`, `plan`, `build`, `write`, `test`, `review`, `sort`, `link`. |

Ein einziges Programm sollte den vollständigen Stand bei Änderungen und mindestens alle zehn Sekunden als neue Datei schreiben und die alte in einem Schritt ersetzen. Nur aktualisieren, solange der Stand wirklich bestätigt ist. Namen und Reihenfolge stabil halten. Bei doppelten Namen, falschem Format, Zeitstempeln in der Zukunft oder veraltetem Stand leert sich die Ansicht. Die Detailansicht zeigt die letzten fünf beobachteten Schritte des aktuellen Projekts mit lokaler Beobachtungszeit, keine Terminalaufzeichnung.

![Beispiel für einen gemeldeten Testschritt](docs/daf_tools-detail.png)

## Datenschutz und Prüfung

Nur öffentliche Kürzel eintragen. Das Format prüft die Struktur, nicht die Vertraulichkeit eines Namens. Keine Passwörter, Zugänge, persönlichen Daten, privaten Projektnamen oder Logs verwenden. Nur eine eigene reguläre Statusdatei verwenden. Der Server lauscht nur lokal und hat keine Nutzeranmeldung. Nicht weiterleiten und nicht auf einem ungeschützten Mehrbenutzersystem betreiben. Vor dem Teilen eigener Screenshots auf vertrauliche Inhalte achten.

**Fehlende Bilder:** Ordner vollständig entpacken. **Keine Daten:** Dateipfad, Änderungszeit, Schreibweise und eindeutige Namen prüfen. Die Adresse oben unverändert übernehmen. **Tests:** `python -m unittest -v` im Projektordner ausführen.
