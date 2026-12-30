# Eigene Kommandos definieren

[English](commands.en.md) · [Zurück zum README](../README.md)

Ein Kommando schreibt einen festen Ganzzahlwert auf Index/Subindex 0 des Sensors – gedacht für Herstellerbefehle, die nicht in der IODD stehen, z. B. „Kalibrierung starten“. Im Profileditor gehört dazu ein `commands`-Array auf oberster Ebene, neben `parameters`:

```json
{
  "commands": [
    {
      "index": 2,
      "value": 208,
      "name": "Leeren Tank abgleichen",
      "description": "Kalibriert den Sensor auf den leeren Tank"
    },
    {
      "index": 2,
      "value": 209,
      "name": "Vollen Tank abgleichen",
      "description": "Kalibriert den Sensor auf den vollen Tank"
    }
  ]
}
```

- `index`: Parameterindex (0–65535). Mehrere Kommandos dürfen sich denselben Index teilen, wie hier – typisch für einen „System Command“-Parameter, bei dem verschiedene Werte verschiedene Befehle auslösen. Eindeutig sein muss die Kombination aus `index` **und** `value`.
- `value`: der zu schreibende Wert, ein einzelnes Byte (0–255). Subindex ist immer 0.
- `name`, `description`: Beschriftung und Hilfetext für den „Senden“-Button im IO-Link-Panel.

Im IO-Link-Panel erscheint das Kommando unter **Kommandos anzeigen** neben der Parameterliste; ein Klick auf **Senden** schreibt den Wert sofort, ohne weiteren Bestätigungsdialog. Vor jedem Senden wird die Gerätekennung frisch gegen `match` geprüft, damit ein zwischenzeitlich getauschter, andersartiger Sensor nicht versehentlich denselben Befehl bekommt.
