<img src="https://github.com/100prznt/ha-iolink-master/raw/main/custom_components/iolink_master/brand/icon@2x.png" alt="Logo" width="96">

# IO-Link Master für Home Assistant

**Deutsch** | [English](https://github.com/100prznt/ha-iolink-master/blob/main/README.en.md)

[![Version](https://img.shields.io/github/v/release/100prznt/ha-iolink-master?label=version&color=blue)](https://github.com/100prznt/ha-iolink-master/releases)
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom%20Repository-41BDF5)](https://www.home-assistant.io/integrations/marketplace/)
[![Tests](https://github.com/100prznt/ha-iolink-master/actions/workflows/tests.yml/badge.svg)](https://github.com/100prznt/ha-iolink-master/actions/workflows/tests.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](https://github.com/100prznt/ha-iolink-master/blob/main/LICENSE)

Diese Integration verbindet die ifm IO-Link-Master **AL1350, AL1351, AL1352 und AL1353 mit IoT Core** direkt mit Home Assistant. Druck, Durchfluss, Temperatur und Gerätezustände werden zu Entitäten für Dashboards, Verläufe und Automationen. Eine Cloud, ein MQTT-Broker oder Node-RED ist nicht nötig.

![Portübersicht des IO-Link-Panels im Dunkelmodus: Master AL1351 mit angeschlossenen Sensoren und den Messwerten des gewählten Ports](https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/panel-dark.png)

*Portübersicht im Dunkelmodus mit Beispieldaten*

<img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/card-dark.png" alt="Dashboard-Karte im Dunkelmodus: Master AL1350 mit leuchtenden LEDs, daneben Status, Temperatur, Spannung, Strom und Leistung" width="49%"> <img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/sm9000-dark.png" alt="Dashboard-Karte im Dunkelmodus: Durchflusssensor SM9000 mit leuchtendem Display, darunter Status, Durchfluss, Zähler, Temperatur und Schaltausgänge" width="49%">

*Zwei der vier Karten für Dashboards: IO-Link Master und SM9000 mit Live-Display*

[Funktionen](#funktionen) · [Geräte](#unterstützte-geräte) · [Installation](#installation) · [Karten](#karten-für-dashboards) · [Parametersicherung](#parametersicherung--sensortausch) · [Eigene Geräte](#eigene-geräte--iodd-import)

> Dieses Projekt basiert auf [JS-DE-Tech/hacs-ifm-io-link-master-al13xx-iot](https://github.com/JS-DE-Tech/hacs-ifm-io-link-master-al13xx-iot) und wird von [100prznt](https://github.com/100prznt) unabhängig weiterentwickelt. [Änderungen gegenüber dem Original](docs/changes.md)

## Funktionen

**Verbindung**

- Lokale Abfrage des IoT Core, standardmäßig alle zwei Sekunden und je Master einstellbar
- Master per DHCP-Erkennung, Netzsuche oder Adresse einrichten, auch mehrere

**Panel „IO-Link“ in der Seitenleiste**

- Portübersicht mit Masterabbildung, LEDs, Verbindungslinien und Live-Messwerten
- Link zum IoT-Core Visualizer, der Weboberfläche des Masters (nur im selben Netzwerk erreichbar)
- Bezeichnung, Home-Assistant-Bereich und Verwendungszweck je Port
- Pin 4 zwischen IO-Link, Digitalausgang, Digitaleingang und Deaktiviert umschalten

**Karten für Dashboards**

- Master mit leuchtenden LEDs, Status, Temperatur, Spannung, Strom und Leistung
- Durchflusssensor SM9000 mit Live-Display und Messwerten
- Manometer PG1406 mit LED-Zeiger und Digitalanzeige
- E/A-Modul AL5121 mit leuchtenden Kanal-LEDs und allen 16 Zuständen

**Entitäten in Home Assistant**

| Quelle | Entität |
|---|---|
| Messwerte und Zustände der Sensoren | `sensor`, `binary_sensor` |
| Ausgewählte Geräteparameter | `sensor`, bei schreibbaren Ganzzahlen `number` oder `select` |
| Pin 2 (immer Digitaleingang) | `binary_sensor` |
| Pin 4 als Digitaleingang / Digitalausgang | `binary_sensor` / `switch` |
| Freigegebene Ausgänge von IO-Link-Modulen | `switch` |
| Spannung, Leistung, Temperatur und Status des Masters | `sensor`, `binary_sensor` |

**Geräte und Parameter**

- Gerätebibliothek: ein Profil anlegen und an mehreren Ports verwenden
- IODD-Dateien der Hersteller importieren oder eigene Profile schreiben und testen
- Parameter lesen, sichern und nach einem Sensortausch wiederherstellen
- Feste Herstellerkommandos senden, z. B. eine Kalibrierung starten

### Wann wird auf Geräte geschrieben?

Die laufende Messwerterfassung liest nur. Geschrieben wird ausschließlich, wenn

- du eine Parameterwiederherstellung oder einen Portmodus-Wechsel nach der Vorschau bestätigst,
- du im Panel ein Herstellerkommando sendest,
- du im Panel die Freigabe eines eingeschalteten Ausgangs entziehst oder dem Port ein anderes Profil gibst, dann schaltet der Ausgang aus,
- eine `number`-, `select`- oder `switch`-Entität gesetzt wird, von Hand oder durch eine Automation.

Die Netzwerkeinstellungen des Masters ändert die Integration nie.

## Unterstützte Geräte

| Gerät | Umfang | Erprobung |
|---|---|---|
| **ifm AL1350** | IoT-Master mit vier IO-Link-Ports | Zwei reale Master getestet |
| **ifm AL1351** | wie AL1350, graue Ausführung für die Lebensmittelindustrie | Hardwaretest ausstehend |
| **ifm AL1352** | IoT-Master mit acht IO-Link-Ports | Hardwaretest ausstehend |
| **ifm AL1353** | wie AL1352, graue Ausführung für die Lebensmittelindustrie | Hardwaretest ausstehend |
| **ifm PN7094** | Druck, Gerätestatus, OUT1/OUT2; Profile für Default und Status B | Status B an realen Sensoren geprüft |
| **ifm PN7096** | Druck, Gerätestatus, OUT1/OUT2; Profile für Default und Status B | Status B an realen Sensoren geprüft |
| **ifm LDH292** | Luftfeuchte, Temperatur, Gerätestatus | Hardwaretest ausstehend |
| **ifm PG1406** | Druck (-0,124…2,5 bar), Gerätestatus, SSC1.1/SSC1.2 | Hardwaretest ausstehend |
| **ifm SM9000** | Durchfluss (5…300 l/min), Totalisator, Temperatur, OUT1/OUT2 | Am realen Sensor geprüft |
| **ifm SV4200** | Durchfluss (1,0…20,0 l/min), Temperatur, OUT1/OUT2 | Hardwaretest ausstehend |
| **ifm KQ1000** | Füllstand (Distanz), Gerätestatus, OUT1/OUT2/OUT3; Tankabgleich-Kommandos (leer/voll), Werksreset, Blinken | Hardwaretest ausstehend |
| **ifm AL5121** | E/A-Modul mit 16 Kanälen, je Kanal Ein- oder Ausgang | Hardwaretest ausstehend |
| **Speck BADU FlowSonic Plus** | Durchfluss, Temperatur, zwei Summenzähler und Zustandsflags | Reale Messwerte und Node-RED-Zuordnung geprüft |
| **Weitere IO-Link-Geräte** | IODD-Import oder eigenes JSON-Profil | Abhängig von Geräteformat und unterstützten Datentypen |

## Installation

**Voraussetzungen**

- Home Assistant ab 2026.11, getestet mit 2026.12.4
- Master mit erreichbarem IoT Core
- Administratorrechte in Home Assistant für das Panel
- HTTPS, falls der Zugriff auf den Master mit einem Passwort geschützt ist

### Über den Marketplace

1. **Einstellungen → Marketplace** öffnen und **Über Link hinzufügen** wählen. Dafür muss ein GitHub-Konto verbunden sein, Home Assistant führt dich hindurch.
2. `https://github.com/100prznt/ha-iolink-master` eintragen und hinzufügen.
3. **IO-Link Master** öffnen und installieren.
4. Home Assistant neu starten, falls es dazu auffordert.

### Manuell

Den Ordner `custom_components/iolink_master` nach `/config/custom_components/iolink_master` kopieren und Home Assistant neu starten.

### Master und Sensoren einrichten

1. **Einstellungen → Geräte & Dienste → Integration hinzufügen → IO-Link Master** öffnen.
2. Das private Netzwerk durchsuchen oder die Adresse des Masters eingeben. Liegt er in einem anderen VLAN, die Adresse eingeben.
3. In der Seitenleiste **IO-Link** öffnen und einen Port auswählen.
4. Ein Geräteprofil zuweisen. Zum Gerät passende Profile sind in der Auswahl markiert.
5. Gerätebezeichnung, Bereich und Verwendungszweck festlegen und speichern.

### Ausgänge am AL5121

Das Modul hat keine Einstellung für Ein- oder Ausgang. Alle 16 Kanäle erscheinen deshalb als `binary_sensor`, schalten lässt sich zunächst keiner. Unter **Ausgänge freigeben** wählst du die Kanäle mit Aktor, sie bekommen je eine `switch`-Entität.

- **Nur Aktoren freigeben:** Ein eingeschalteter Kanal legt auch an einen angeschlossenen Sensor Spannung an.
- **Ausfall von Home Assistant:** Die Ausgänge behalten voraussichtlich ihren Zustand. Der Parameter 15000 des Moduls greift nur, wenn die IO-Link-Verbindung zum Master abbricht. Verbraucher, die nicht dauerhaft laufen dürfen, brauchen eine eigene Absicherung.
- **Nicht für Sicherheitsfunktionen** und nicht für kurze Impulse, die Eingänge werden nur im eingestellten Intervall abgefragt.

## Karten für Dashboards

### IO-Link Master

Dashboard bearbeiten, **Karte hinzufügen** wählen und nach **IO-Link Master** suchen. Eine Ressource muss nicht eingetragen werden. Fehlt die Karte nach der Installation, die Seite neu laden.

- **Master:** welcher Master gezeigt wird, ohne Auswahl der erste
- **Name:** eigene Überschrift, sonst der Name des Masters

Ein Klick auf einen Diagnosewert öffnet den Verlauf. Die Karte funktioniert auch für Benutzer ohne Administratorrechte. In YAML:

```yaml
type: custom:iolink-master-card
name: Heizungsraum
```

### SM9000 mit Live-Display

Die Karte **IO-Link SM9000** zeichnet den Durchflusssensor mit seinem Display und den Anzeige-LEDs, darunter alle Messwerte. Ein Tipp auf das Display schaltet zwischen Durchfluss (m³/h und l/min), Zählerstand und Temperatur um, nach 30 Sekunden erscheint wieder der eingestellte Wert.

- **Sensor:** welcher SM9000 gezeigt wird, ohne Auswahl der erste
- **Name:** eigene Überschrift, sonst der Name des Sensors
- **Display zeigt:** Wert, der dauerhaft angezeigt wird. Die Anzeigeeinstellung am Gerät wird nicht übernommen.

### PG1406 mit LED-Zeiger

<img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/pg1406-dark.png" alt="Dashboard-Karte im Dunkelmodus: Manometer PG1406 mit LED-Zeiger, Farbbereichen und Digitalanzeige, darunter die Messwerte" width="49%">

Die Karte **IO-Link PG1406** zeichnet das Manometer mit LED-Zeiger, Digitalanzeige, Schaltzustands- und Status-LED, darunter alle Messwerte.

- **Sensor:** welches PG1406 gezeigt wird, ohne Auswahl das erste
- **Name:** eigene Überschrift, sonst der Name des Sensors
- **Digitalanzeige:** bar oder psi
- **LED-Kranz:** nur der Zeiger oder zusätzlich die Farbbereiche der Werkseinstellung

Einstellungen am Gerät wie Einheit, Layout und eigene Farbbereiche übernimmt die Karte nicht. Die LED „Output“ folgt dem Schaltsignal SSC1.1, das ab Werk auf OUT1 liegt.

### AL5121 mit Kanal-LEDs

<img src="https://github.com/100prznt/ha-iolink-master/raw/main/docs/images/al5121-dark.png" alt="Dashboard-Karte im Dunkelmodus: E/A-Modul AL5121 mit leuchtenden LEDs, daneben die Zustände der 16 Kanäle" width="49%">

Die Karte **IO-Link AL5121** zeichnet das Modul mit leuchtenden LEDs und listet alle 16 Kanäle auf. Freigegebene Ausgänge zeigen Ein oder Aus, alle anderen Kanäle Aktiv oder Inaktiv. Ein Klick öffnet die Entität, bei Ausgängen lässt sich dort schalten. Hast du die Entität umbenannt, steht ihr Name in der Karte.

- **Modul:** welches AL5121 gezeigt wird, ohne Auswahl das erste
- **Name:** eigene Überschrift, sonst der Name des Moduls

Die Zuordnung der LEDs zu den Kanälen (von oben MP0 bis MP15) ist eine Annahme und noch nicht am Gerät geprüft. Die LED ERROR bleibt in der Karte immer dunkel.

## Parametersicherung & Sensortausch

Im Panel unter **Sensortausch & Sicherung**:

| Aktion | Bedeutung |
|---|---|
| **Parametersicherung erstellen** | Aktuelle Profilparameter lesen und eine vollständige Sicherung für diesen Port in HA speichern. |
| **Parametersicherung wiederherstellen** | Die gespeicherte Port-Sicherung prüfen und nach Vorschau und Bestätigung auf den angeschlossenen Sensor übertragen. |
| **Sicherung als JSON herunterladen** | Die gespeicherte Sicherung auf dem eigenen Computer ablegen. |
| **JSON-Sicherung wiederherstellen** | Eine vorhandene JSON-Datei auswählen und mit demselben Prüf- und Bestätigungsablauf verwenden. |
| **Protokoll herunterladen** | Ursprüngliche Werte, bestätigte Änderungen und Fehler des letzten Wiederherstellungsversuchs nachvollziehen. |

- **Passendes Gerät:** Gerätekennung und Profil müssen übereinstimmen, die Seriennummer darf abweichen.
- **Übertragung:** Schreibbare Parameter werden einzeln übertragen und zurückgelesen. Unveränderte Werte, reine Lesewerte und Systembefehle werden ausgelassen.
- **Bei einem Fehler:** Der Vorgang stoppt. Bereits übertragene Werte bleiben bestehen, es gibt keinen automatischen Rollback.
- **Umfang:** Gesichert werden nur die Parameter aus dem Profil, kein vollständiges Geräteabbild.

Die Data-Storage-Funktion des Masters ist davon unabhängig und wird nicht aktiviert. [Technische Hinweise](docs/technical-notes.md)

## Eigene Geräte & IODD-Import

**Mit IODD:** In der **Gerätebibliothek** die ZIP- oder XML-Datei des Herstellers importieren, die Variante auswählen und die Vorschau prüfen. Gerätebilder werden nur aus ZIP-Dateien übernommen. Was der Import nicht unterstützt, zeigt er als Hinweis an.

**Ohne IODD:** Den Port als **Unbekannt** zuweisen und die Debug-Datei herunterladen. Aus Rohwerten und Gerätekennung lässt sich ein JSON-Profil erstellen und direkt im Panel testen. Profile enthalten nur Daten, keinen ausführbaren Code.

Mehr dazu: [Alle mitgelieferten Profile mit Bild](docs/profiles.md) · [Profilformat und Beispiele](docs/device-profiles.md) · [Eigene Kommandos](docs/commands.md)

**Tagesverbrauch:** Aus einem Summenzähler lässt sich mit einem Verbrauchszähler-Helfer in Home Assistant ein Tageswert bilden, z. B. das heute gefilterte Wasservolumen.

## Entwicklung

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m ruff check custom_components tests tests_ha scripts
for file in custom_components/iolink_master/frontend/*.js; do node --check "$file"; done
```

`python scripts/preview.py` startet eine Demo mit Beispielwerten: das Panel unter `http://127.0.0.1:8765/`, die Karte unter `http://127.0.0.1:8765/card`. `python scripts/package.py` erstellt das Installationspaket. [Prüfumfang](docs/validation.md)

## Rückmeldungen

Fehler, Erfahrungen mit AL1351, AL1352 und AL1353 und neue Sensorprofile sind als [GitHub-Issue](https://github.com/100prznt/ha-iolink-master/issues) willkommen. Bitte Modell, Firmware und Integrationsversion nennen. Debug-Dateien und Sicherungen können private Bezeichnungen und Seriennummern enthalten, prüfe sie vor dem Hochladen.

## Lizenz und Projekt

Der selbst erstellte Programmcode steht unter der [MIT-Lizenz](LICENSE). Herstellerbilder, IODD-Auszüge und Produktnamen behalten ihre jeweiligen Rechte. [Bild- und Quellenhinweise](docs/assets.md)

Dies ist eine unabhängige Community-Integration von **100prznt**, basierend auf der Arbeit von **JS-DE-Tech**, kein offizielles Produkt von ifm, Speck oder JUMO.
