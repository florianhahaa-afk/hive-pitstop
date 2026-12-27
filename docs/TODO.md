# Offene Punkte / TODO

## Erledigt in 1.1.0

- [x] **Subagenten:** eigener Raum über `parent`, Start beim Auftraggeber, Rückkehr nach Ende. Ursache des alten Fehlers: Das Format kannte keine Unteragenten, sie fielen mit dem Auftraggeber zusammen.
- [x] **Kanban-Raum / blockierte Arbeit:** `blocked` hält den Raum offen, bis eine frische Meldung 0 nennt. Fehlende oder veraltete Daten gelten nicht als aufgehoben.
- [x] **Kleine Animationen im Pit Stop**, versetzt, mit Pause und reduzierter Bewegung.
- [x] **Optionaler YouTube-Player**, offizielle Einbettung, Verbindung erst nach Klick.
- [x] **Sprechblasen** nur aus öffentlichen Angaben, Demo als Demo markiert.

## Offen

- [ ] **Dot** und **Hermes.bot** getrennt mit echten Statusänderungen prüfen; keine Demo-Daten als Live-Nachweis verwenden.
- [ ] Bestätigte Zwischenergebnisse in Sprechblasen: braucht ein eigenes, freigegebenes Feld in der Quelle.
- [ ] Bildschirmfotos in `docs/` auf 1.1.0 aktualisieren.
