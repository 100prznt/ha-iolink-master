# Defining custom commands

[Deutsch](commands.md) · [Back to the README](../README.en.md)

A command writes a fixed integer value to index/subindex 0 of the sensor – meant for manufacturer commands not covered by the IODD, e.g. "start calibration". In the profile editor this is a top-level `commands` array, next to `parameters`:

```json
{
  "commands": [
    {
      "index": 2,
      "value": 208,
      "name": "Calibrate empty tank",
      "description": "Calibrates the sensor against the empty tank"
    },
    {
      "index": 2,
      "value": 209,
      "name": "Calibrate full tank",
      "description": "Calibrates the sensor against the full tank"
    }
  ]
}
```

- `index`: the parameter index (0–65535). Several commands may share the same index, as shown here – typical for a "system command" parameter where different values trigger different actions. What must be unique is the combination of `index` **and** `value`.
- `value`: the value to write, a single byte (0–255). Subindex is always 0.
- `name`, `description`: label and help text for the **Senden** (“Send”) button in the IO-Link panel.

The command shows up in the IO-Link panel under **Kommandos anzeigen** (“Show commands”), next to the parameter list; clicking **Senden** (“Send”) writes the value immediately, with no further confirmation dialog. Before every send, the connected device's identity is checked fresh against `match`, so a sensor swapped in the meantime doesn't accidentally receive the same command.
