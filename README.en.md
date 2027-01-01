<img src="https://github.com/100prznt/ha-iolink-master/raw/main/custom_components/iolink_master/brand/icon@2x.png" alt="Logo" width="96">

# IO-Link Master for Home Assistant

[Deutsch](https://github.com/100prznt/ha-iolink-master/blob/main/README.md) | **English**

[![Version](https://img.shields.io/github/v/release/100prznt/ha-iolink-master?label=version&color=blue)](https://github.com/100prznt/ha-iolink-master/releases)
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom%20Repository-41BDF5)](https://www.home-assistant.io/integrations/marketplace/)
[![Tests](https://github.com/100prznt/ha-iolink-master/actions/workflows/tests.yml/badge.svg)](https://github.com/100prznt/ha-iolink-master/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](https://github.com/100prznt/ha-iolink-master/blob/main/LICENSE)

This integration connects the ifm IO-Link masters **AL1350, AL1351, AL1352 and AL1353 with IoT Core** directly to Home Assistant. Pressure, flow, temperature and device status become entities for dashboards, history and automations. No cloud, MQTT broker or Node-RED is needed.

![Port overview of the IO-Link panel in dark mode: AL1351 master with connected sensors and the readings of the selected port](https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/panel-dark.png)

*Port overview in dark mode with sample data. The panel is in German.*

<img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/card-dark.png" alt="Dashboard card in dark mode: AL1350 master with lit LEDs next to status, temperature, voltage, current and power" width="49%"> <img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/sm9000-dark.png" alt="Dashboard card in dark mode: SM9000 flow sensor with its display lit, below it status, flow, totalizer, temperature and switching outputs" width="49%">

*Two of the four dashboard cards: IO-Link Master and SM9000 with live display*

[Features](#features) · [Devices](#supported-devices) · [Installation](#installation) · [Cards](#dashboard-cards) · [Parameter backup](#parameter-backup-and-sensor-replacement) · [Custom devices](#custom-devices-and-iodd-import)

> This project is based on [JS-DE-Tech/hacs-ifm-io-link-master-al13xx-iot](https://github.com/JS-DE-Tech/hacs-ifm-io-link-master-al13xx-iot) and is developed independently by [100prznt](https://github.com/100prznt). [Changes from the original](docs/changes.en.md)

## Features

**Connection**

- Local polling of the IoT Core, every two seconds by default and configurable per master
- Set up one or more masters through DHCP discovery, a network scan or their address

**“IO-Link” panel in the sidebar**

- Port overview with master image, LEDs, connecting lines and live readings
- Link to the IoT-Core Visualizer, the master's own web interface (only reachable on the same network)
- Name, Home Assistant area and purpose for each port
- Switch pin 4 between IO-Link, digital output, digital input and disabled

**Dashboard cards**

- Master with lit LEDs, status, temperature, voltage, current and power
- SM9000 flow sensor with live display and readings
- PG1406 pressure gauge with LED pointer and digital display
- AL5121 I/O module with lit channel LEDs and all 16 states

**Home Assistant entities**

| Source | Entity |
|---|---|
| Sensor readings and status | `sensor`, `binary_sensor` |
| Selected device parameters | `sensor`, or `number` / `select` for writable integers |
| Pin 2 (always a digital input) | `binary_sensor` |
| Pin 4 as digital input / digital output | `binary_sensor` / `switch` |
| Released outputs of IO-Link modules | `switch` |
| Voltage, power, temperature and status of the master | `sensor`, `binary_sensor` |

**Devices and parameters**

- Device library: create a profile once and use it on several ports
- Import manufacturer IODD files, or write and test your own profiles
- Read parameters, back them up and restore them after replacing a sensor
- Send fixed manufacturer commands, e.g. to start a calibration

### When does it write to devices?

Routine polling only reads. Values are written only when

- you confirm a parameter restore or a port-mode change after its preview,
- you send a manufacturer command from the panel,
- you withdraw the release of an output that is on, or give its port another profile, which switches the output off,
- a `number`, `select` or `switch` entity is set, by hand or by an automation.

The integration never changes the master's network settings.

## Supported devices

| Device | Scope | Validation |
|---|---|---|
| **ifm AL1350** | IoT master with four IO-Link ports | Tested on two physical masters |
| **ifm AL1351** | Same as AL1350, grey version for the food industry | Hardware test pending |
| **ifm AL1352** | IoT master with eight IO-Link ports | Hardware test pending |
| **ifm AL1353** | Same as AL1352, grey version for the food industry | Hardware test pending |
| **ifm PN7094** | Pressure, device status, OUT1/OUT2; Default and Status B profiles | Status B checked on physical sensors |
| **ifm PN7096** | Pressure, device status, OUT1/OUT2; Default and Status B profiles | Status B checked on physical sensors |
| **ifm LDH292** | Humidity, temperature, device status | Hardware test pending |
| **ifm PG1406** | Pressure (-0.124…2.5 bar), device status, SSC1.1/SSC1.2 | Hardware test pending |
| **ifm SM9000** | Flow (5…300 l/min), totalizer, temperature, OUT1/OUT2 | Checked on a physical sensor |
| **ifm SV4200** | Flow (1.0…20.0 l/min), temperature, OUT1/OUT2 | Hardware test pending |
| **ifm KQ1000** | Fill level (distance), device status, OUT1/OUT2/OUT3; tank calibration commands (empty/full), factory reset, blink | Hardware test pending |
| **ifm AL5121** | I/O module with 16 channels, each an input or output | Hardware test pending |
| **Speck BADU FlowSonic Plus** | Flow, temperature, two totalizers and status flags | Real readings and Node-RED mapping checked |
| **Other IO-Link devices** | IODD import or a custom JSON profile | Depends on the device format and supported data types |

## Installation

**Requirements**

- Home Assistant 2026.11 or later, tested with 2026.12.4
- A master with a reachable IoT Core
- Administrator permissions in Home Assistant for the panel
- HTTPS if access to the master is password-protected

### Through the Marketplace

1. Open **Settings → Marketplace** and select **Add from link**. This needs a connected GitHub account; Home Assistant guides you through it.
2. Enter `https://github.com/100prznt/ha-iolink-master` and add it.
3. Open **IO-Link Master** and install it.
4. Restart Home Assistant if it asks you to.

### Manual installation

Copy the `custom_components/iolink_master` folder to `/config/custom_components/iolink_master` and restart Home Assistant.

### Setting up masters and sensors

1. Open **Settings → Devices & services → Add integration → IO-Link Master**.
2. Scan the private network or enter the master's address. If it is in another VLAN, enter the address.
3. Open **IO-Link** in the sidebar and select a port.
4. Assign a device profile. Profiles matching the device are marked in the list.
5. Set the device name, area and purpose, then save.

### Outputs of the AL5121

The module has no setting for input or output. All 16 channels therefore appear as `binary_sensor`, and none can be switched at first. Under **Ausgänge freigeben** (release outputs) you choose the channels with an actuator, each gets a `switch` entity.

- **Release actuators only:** a channel that is switched on also applies voltage to a connected sensor.
- **If Home Assistant fails:** the outputs are expected to keep their state. Parameter 15000 of the module only takes effect when the IO-Link connection to the master is lost. Loads that must not run permanently need their own protection.
- **Not for safety functions** and not for short pulses, inputs are only polled at the configured interval.

## Dashboard cards

### IO-Link Master

Edit a dashboard, choose **Add card** and search for **IO-Link Master**. No resource has to be added. If the card is missing after the installation, reload the page.

- **Master:** the master to show, the first one if none is selected
- **Name:** your own heading, otherwise the name of the master

Clicking a diagnostic value opens its history. The card also works for users without administrator rights. In YAML:

```yaml
type: custom:iolink-master-card
name: Boiler room
```

### SM9000 with live display

The **IO-Link SM9000** card draws the flow sensor with its display and indicator LEDs, followed by all readings. Tapping the display switches between flow (m³/h and l/min), totalizer and temperature; after 30 seconds the configured value returns.

- **Sensor:** the SM9000 to show, the first one if left empty
- **Name:** custom heading, otherwise the name of the sensor
- **Display zeigt (display shows):** the value shown permanently. The display setting of the device itself is not read.

### PG1406 with LED pointer

<img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/pg1406-dark.png" alt="Dashboard card in dark mode: PG1406 pressure gauge with LED pointer, colour ranges and digital display above the readings" width="49%">

The **IO-Link PG1406** card draws the gauge with its LED pointer, digital display, output and status LEDs, followed by all readings.

- **Sensor:** the PG1406 to show, the first one if left empty
- **Name:** your own heading, otherwise the name of the sensor
- **Digitalanzeige (digital display):** bar or psi
- **LED-Kranz (LED ring):** the pointer only, or also the factory colour ranges

Settings made on the device, such as unit, layout and your own colour ranges, are not applied to the card. The "Output" LED follows the switching signal SSC1.1, which is assigned to OUT1 by default.

### AL5121 with channel LEDs

<img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/al5121-dark.png" alt="Dashboard card in dark mode: AL5121 I/O module with lit LEDs next to the states of its 16 channels" width="49%">

The **IO-Link AL5121** card draws the module with its lit LEDs and lists all 16 channels. Released outputs show Ein or Aus (on/off), all other channels Aktiv or Inaktiv (active/inactive). A click opens the entity, where outputs can be switched. If you renamed the entity, the card shows its name.

- **Modul (module):** the AL5121 to show, the first one if left empty
- **Name:** your own heading, otherwise the name of the module

The order of the LEDs (MP0 to MP15 from the top) is an assumption and not yet checked on the device. The ERROR LED always stays dark in the card.

## Parameter backup and sensor replacement

In the panel under **Sensortausch & Sicherung** (“Sensor replacement & backup”):

| Interface action | Meaning |
|---|---|
| **Parametersicherung erstellen** | Create a parameter backup: read the current profile parameters and save the complete backup for this port in HA. |
| **Parametersicherung wiederherstellen** | Restore the stored port backup to the connected sensor after validation, preview and confirmation. |
| **Sicherung als JSON herunterladen** | Download the stored backup as a JSON file to your computer. |
| **JSON-Sicherung wiederherstellen** | Select an existing JSON backup and restore it through the same validation and confirmation process. |
| **Protokoll herunterladen** | Download the report showing original values, confirmed changes and errors from the last restore attempt. |

- **Matching device:** device identification and profile must match; the serial number may differ.
- **Transfer:** writable parameters are transferred one by one and read back. Unchanged values, read-only values and system commands are skipped.
- **On an error:** the process stops. Values already written stay in place; there is no automatic rollback.
- **Scope:** only the parameters in the profile are backed up, not a complete device image.

The master's own Data Storage function is separate and is not enabled. [Technical notes (German)](docs/technical-notes.md)

## Custom devices and IODD import

**With an IODD:** import the manufacturer's ZIP or XML file in the **Gerätebibliothek** (“Device library”), select the variant and check the preview. Device images are only taken from ZIP files. Anything the importer does not support is shown as a note.

**Without an IODD:** assign the port as **Unbekannt** (“Unknown”) and download the debug file. Its raw values and device identification help you create a JSON profile, which you can test directly in the panel. Profiles contain only data, no executable code.

More: [All included profiles with pictures (German)](docs/profiles.md) · [Profile format and examples (German)](docs/device-profiles.md) · [Custom commands](docs/commands.en.md)

**Daily consumption:** a Utility Meter helper in Home Assistant turns a totalizer into a daily value, e.g. the volume of water filtered today.

## Development

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m ruff check custom_components tests tests_ha scripts
for file in custom_components/iolink_master/frontend/*.js; do node --check "$file"; done
```

`python scripts/preview.py` starts a demo with sample values: the panel at `http://127.0.0.1:8765/`, the card at `http://127.0.0.1:8765/card`. `python scripts/package.py` builds the installation archive. [Validation scope (German)](docs/validation.md)

## Feedback

Bug reports, experiences with AL1351, AL1352 and AL1353 and new sensor profiles are welcome as [GitHub issues](https://github.com/100prznt/ha-iolink-master/issues). Please include the model, firmware and integration version. Debug files and backups can contain private names and serial numbers, so check them before uploading.

## Licence and project

The project's own source code is licensed under the [MIT licence](LICENSE). Manufacturer images, IODD excerpts and product names retain their respective rights. [Image credits and sources (German)](docs/assets.md)

This is an independent community integration by **100prznt**, based on the work of **JS-DE-Tech**, not an official product of ifm, Speck or JUMO.
