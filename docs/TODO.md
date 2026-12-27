# Offene Punkte / TODO

## Subagenten-Anzeige / Subagent display

- [ ] **Erinnerung (27.12.2026):** Subagenten werden im HIVE nicht richtig angezeigt. Das tatsächliche Anzeigeverhalten mit den realen Agentenstatusmeldungen vergleichen und die Ursache beheben.
- [ ] Danach prüfen: Subagenten erscheinen beim Start, zeigen ihren korrekten Status und verschwinden bzw. kehren nach Ende der Aufgabe in den Pit Stop zurück. Keine erfundenen Agenten oder Statusmeldungen.

Status: offen. Ursache und konkrete Fehlerbilder noch nicht verifiziert; keine Implementierung in diesem Commit.

## Dot und Hermes.bot

- [ ] **Dot:** Darstellung und tatsächliche Statuszuordnung im HIVE nacharbeiten und verifizieren.
- [ ] **Hermes.bot:** Darstellung und tatsächliche Statuszuordnung im HIVE nacharbeiten und verifizieren.
- [ ] Beide getrennt mit echten Statusänderungen prüfen; keine Demo-Daten als Live-Nachweis verwenden.

## Kanban-Raum / Kanban room

- [ ] **Erinnerung (27.12.2026):** Kanban-Raum offen und sichtbar lassen, solange mindestens eine zugehörige Aufgabe blockiert ist. Erst wenn die Blockierung tatsächlich aufgehoben ist, darf der Raum nach dem normalen Statusablauf wieder schließen bzw. in den Pit Stop zurückkehren.
- [ ] Test: blockiert → Raum bleibt sichtbar; weiterhin blockiert → bleibt offen; Blockierung aufgehoben → normaler Statuswechsel. Fehlende oder veraltete Live-Daten nicht fälschlich als aufgehobene Blockierung behandeln.

## Pit Stop – kleine Agenten-Animationen / Idle animations

- [ ] Kleine, abwechslungsreiche Animationen für wartende Agenten im Pit Stop ergänzen: zum Beispiel Kaffeetrinken, Winken, kurze Gespräche, Blickbewegungen oder dezente Gesten. Nicht alle gleichzeitig; ruhig und ressourcenschonend.
- [ ] Animationen müssen beim echten Arbeitsbeginn in den korrekten Arbeitsstatus übergehen. Keine dekorative Animation als echten Arbeitsfortschritt ausgeben. Reduzierte Bewegung respektieren und flüssige Darstellung bei mehreren Agenten prüfen.

## Optionaler YouTube-Player / Optional YouTube player

- [ ] Prüfen, ob ein eingebauter, optionaler YouTube-Player im Pit Stop sinnvoll ist. Video bewusst auswählen und starten; kein Autoplay. Offline-Demo und Live-Statusanzeige müssen auch ohne Player und Internet unverändert funktionieren. Nur offizielle Einbettung, erst beim bewussten Öffnen Verbindung zu YouTube herstellen.

## Agenten-Sprechblasen / Agent speech bubbles

- [ ] Kurze Sprechblasen an den Agenten anzeigen, die verständlich über ihre aktuelle Arbeit sprechen: aktueller Schritt, bestätigtes Zwischenergebnis oder konkreter Blocker. Echte freigegebene Statusmeldungen verwenden, keine privaten Prompts, Logs oder erfundenen Arbeitsschritte.
- [ ] Blasen dezent und zeitlich versetzt einblenden, damit die Büros lesbar bleiben. Demo-Dialoge eindeutig als Demo markieren; bei fehlenden Live-Daten keine Arbeit erfinden. Prüfen, ob die Meldung zur richtigen Agentenidentität und Aufgabe gehört.
