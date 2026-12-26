# HIVE · Pit Stop – Anleitung

[English](README.md) · [Beispieldaten](example.json)

Ein bis sieben Agenten, Skripte oder Aufgaben teilen sich eine Lounge. Sobald jemand arbeitet, erscheint ein Büro mit Projektname und eigenem Weg. Ein Klick zeigt den gemeldeten Schritt. Wenn die Arbeit endet, kehrt die Figur in den Pit Stop zurück.

![Pit Stop mit zwei aktiven Büros](docs/daf_tools-overview.png)

## Ohne Installation ausprobieren

1. Auf GitHub **Code → Download ZIP** wählen. Das ZIP vollständig entpacken.
2. **`index.html`** im Browser öffnen und oben auf **DE** klicken. `art/`, `app.js` und `style.css` müssen im selben Ordner bleiben. Die Demo läuft offline.
3. Mit **+** und **−** Büros öffnen und schließen. **Zurück** bringt alle in die Lounge. Ein Klick auf Büro oder Name öffnet die Details. **Esc** schließt sie.

Die Demo nutzt erfundene Namen und Aufträge. Sie startet keine KI und steuert keine Programme.

| Pause | Sieben Büros |
| --- | --- |
| ![Alle im Pit Stop](docs/daf_tools-lounge.png) | ![Alle bei der Arbeit](docs/daf_tools-team.png) |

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
