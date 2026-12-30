# IO-Link Master für Home Assistant

**Deutsch** | [English](https://github.com/100prznt/ha-iolink-master/blob/main/README.en.md)

<p align="center"><strong>Industriesensorik für dein Smart Home.<br>Pool, Heizung und Druckluft – lokal verbunden und gemeinsam im Blick.</strong></p>

[![Version](https://img.shields.io/badge/version-0.10.0-blue)](https://github.com/100prznt/ha-iolink-master/blob/main/custom_components/iolink_master/manifest.json)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-Custom%20Integration-41BDF5?logo=home-assistant&logoColor=white)](https://www.home-assistant.io/)
[![HACS](https://img.shields.io/badge/HACS-Custom%20Repository-41BDF5)](https://www.hacs.xyz/)
[![Tests](https://github.com/100prznt/ha-iolink-master/actions/workflows/tests.yml/badge.svg)](https://github.com/100prznt/ha-iolink-master/actions/workflows/tests.yml)
[![Local](https://img.shields.io/badge/Verbindung-Lokal-success)](#funktionen)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow)](https://github.com/100prznt/ha-iolink-master/blob/main/LICENSE)

> **Eigenständige Weiterentwicklung.** Dieses Projekt basiert auf [JS-DE-Tech/hacs-ifm-io-link-master-al13xx-iot](https://github.com/JS-DE-Tech/hacs-ifm-io-link-master-al13xx-iot) und wird von [100prznt](https://github.com/100prznt) unabhängig weiterentwickelt – siehe [Änderungen gegenüber dem Original](#änderungen-gegenüber-dem-original).

Die Integration **IO-Link Master** verbindet die ifm-Master **AL1350, AL1351, AL1352 und AL1353 mit IoT Core** direkt mit Home Assistant. Druck, Durchfluss, Temperatur und Gerätezustände werden zu nutzbaren Entitäten für Dashboards, Verläufe und eigene Automationen – ohne Cloud, MQTT-Broker oder Node-RED als Zwischenstation.

Im grafischen IO-Link-Panel steht der Master in der Mitte. Seine Ports führen zu den angeschlossenen Geräten mit Bild, Bezeichnung, Bereich, Verwendungszweck und Live-Messwerten. Eine gemeinsame Gerätebibliothek, IODD-Import und Parametersicherungen machen aus einzelnen Sensoren eine übersichtliche Anlage.

**Ursprünglich von [JS-DE-Tech](https://github.com/JS-DE-Tech) für eine reale Pool-, Heizungs- und Druckluftinstallation entwickelt.**

<p align="center"><a href="#funktionen">Funktionen</a> · <a href="#installation">Installation</a> · <a href="#parametersicherung--sensortausch">Parametersicherung</a> · <a href="#eigene-ger%C3%A4te--iodd-import">Eigene Geräte</a></p>


## Änderungen gegenüber dem Original

Gegenüber dem Original-Projekt von JS-DE-Tech ergänzt dieses Projekt bisher:

- **Parameter als Home-Assistant-Entity (ab 0.2.0):** Herstellerparameter lassen sich in der Parameterliste je Port gezielt auswählen und als eigene Entity anlegen – als `sensor` (nur lesend) oder, bei schreibbaren Ganzzahlparametern, als `number` (freier Wertebereich) oder `select` (feste Werteliste, z. B. Prozentstufen), jeweils auch aus Home Assistant heraus setzbar. Alle drei werden unabhängig vom schnellen Prozessdaten-Poll gelesen: beim Hinzufügen, nach jeder Änderung und stündlich. Details unter [Parameter als Home-Assistant-Entity](docs/device-profiles.md#parameter-als-home-assistant-entity).
- **Master-Diagnose als Entity (ab 0.3.0):** Versorgungsspannung, Leistungsaufnahme (aus Spannung × Strom berechnet, da der Master selbst keinen Leistungswert liefert), Temperatur und Supervision-Status des Masters (AL1350 bis AL1353 selbst, nicht der angeschlossenen Sensoren) stehen als eigene `sensor`- bzw. `binary_sensor`-Entität zur Verfügung und werden zusätzlich als Kennzahl auf der Portübersicht angezeigt.
- **Digitaleingang Pin 2 als Entity (ab 0.4.0):** Pin 2 jedes IO-Link-Ports ist hardwareseitig immer ein digitaler Eingang, unabhängig vom Portmodus oder einem zugewiesenen Geräteprofil. Steht ab sofort als eigene `binary_sensor`-Entität je Port zur Verfügung und wird zusätzlich im IO-Link-Panel angezeigt.
- **Portmodus-Umschaltung für Pin 4 (ab 0.5.0):** Pin 4 (C/Q) jedes Ports lässt sich im IO-Link-Panel zwischen IO-Link-Kommunikation und Digitalausgang umschalten – mit geprüfter Vorschau und Bestätigung, analog zur Parameter-Wiederherstellung, da ein Wechsel einen ggf. angeschlossenen IO-Link-Sensor vom Port trennt. Ein Port im DO-Modus bekommt zusätzlich eine eigene `switch`-Entität für den reinen Ausgangszustand (an/aus) – automatisierbar wie jede andere Home-Assistant-Entity.
- **Versionsanzeige (ab 0.6.0):** Der Footer der Portübersicht zeigt die installierte Version. Für Update-Benachrichtigungen selbst ist bewusst kein eigener Mechanismus eingebaut – das übernimmt HACS bereits über seine eigene `update`-Entity (sichtbar unter Einstellungen → Geräte & Dienste bzw. der Updates-Übersicht), sobald für dieses Repository Releases gepflegt werden.
- **Pin-2/Pin-4-Status direkt auf der Portkarte (ab 0.6.1):** Neben dem Steckernamen (X01, X02, …) zeigt ein kleines Badge live den Zustand des Digitaleingangs (Pin 2); ist ein Port als Digitalausgang konfiguriert, kommt ein zweites Badge für dessen Schaltzustand dazu, und die Kartenmitte zeigt statt „Gerät auswählen“ direkt „Digitalausgang (Pin 4) · 24 V, max. 300 mA“.
- **Pin 4 auch als Digitaleingang, volle Modusauswahl (ab 0.7.0):** Pin 4 (C/Q) lässt sich jetzt zwischen IO-Link, Digitalausgang, Digitaleingang und Deaktiviert umschalten (vorher nur IO-Link/Digitalausgang) – über eine echte Auswahl statt eines einzelnen Umschalt-Buttons, weiterhin mit Vorschau und Bestätigung. Im Digitaleingang-Modus bekommt Pin 4 eine eigene `binary_sensor`-Entity, und die Portkarte zeigt für alle drei Nicht-IO-Link-Modi eine passende Kurzbeschreibung samt Badges (`DI2`/`DI4`/`DO`).
- **Herstellerspezifische Kommandos (ab 0.8.0):** Geräteprofile können jetzt eigene, nicht in der IODD beschriebene Schreibkommandos definieren – fester Index und Ganzzahlwert, z. B. um eine Kalibrierung zu starten oder einen Werksreset auszulösen. Im IO-Link-Panel erscheinen sie unter **Kommandos anzeigen** direkt neben der Parameterliste; ein Klick sendet den festen Wert sofort. Vor dem Senden wird die Gerätekennung frisch gegen das Profil geprüft, damit ein zwischenzeitlich getauschter Sensor nicht versehentlich denselben Befehl erhält. Details unter [Profilformat und Beispiele](docs/device-profiles.md).

## Funktionen

| Funktion | Dein Nutzen |
|---|---|
| **Direkte lokale Verbindung** | Der IoT Core liefert Prozessdaten direkt an Home Assistant. Standardmäßig alle zwei Sekunden, je Master einstellbar. |
| **Master finden und einrichten** | DHCP-Erkennung, Suche in einem angegebenen privaten IPv4-Netz oder manuelle IoT-Adresse. Modell und Seriennummer werden geprüft. |
| **Grafische Portübersicht** | Masterabbildung, Verbindungslinien, Gerätekarten und aktuelle Werte in einem eigenen HA-Seitenleisteneintrag **IO-Link**. |
| **Mehrere Master verwalten** | Zwischen Anlagen wechseln, Master umbenennen und bei Bedarf aus Home Assistant entfernen. |
| **Gerätebibliothek für alle Ports** | Ein Geräteprofil einmal anlegen und an mehreren Ports verwenden. Bezeichnung, Bereich und Zweck bleiben je Anschluss individuell. |
| **Herstellerdateien importieren** | IODD-ZIP/XML auswerten, Varianten auswählen und unterstützte Prozessdaten, Parameter und Bilder übernehmen. |
| **Eigene Geräte ergänzen** | Beschreibungen, Bilder und JSON-Übersetzungsprofile bearbeiten und die Übersetzung an einem Rohwert testen. |
| **Unbekannte Geräte untersuchen** | Debug-Datei mit Rohwerten und Gerätekennung herunterladen – als Grundlage für die Profilerstellung, auch mit Unterstützung durch ChatGPT. |
| **Parameter gezielt lesen** | Einzelne Werte oder alle im Profil hinterlegten Herstellerparameter auf Knopfdruck abfragen. |
| **Sichern und wiederherstellen** | Parametersicherung am Port, JSON-Export/-Import, geprüfte Vorschau und Protokoll des Wiederherstellungsversuchs. |
| **Home-Assistant-Entitäten** | Sensoren und binäre Sensoren für Messwerte und Zustände; damit eigene Diagramme, Meldungen und Automationen erstellen. |
| **Parameter als Entity** | In der Parameterliste je Port gezielt Herstellerparameter auswählen; daraus entsteht eine eigene `sensor`-Entity (nur lesend) oder – bei schreibbaren Ganzzahlparametern – eine `number`- oder `select`-Entity, die sich auch aus Home Assistant heraus setzen lässt. |
| **Master-Diagnose als Entity** | Versorgungsspannung, Leistungsaufnahme, Temperatur und Supervision-Status des Masters selbst als `sensor`- bzw. `binary_sensor`-Entität sowie als Kennzahl auf der Portübersicht. |
| **Digitaleingang Pin 2 als Entity** | Pin 2 jedes IO-Link-Ports ist hardwareseitig immer ein digitaler Eingang, unabhängig von Portmodus oder zugewiesenem Profil – als eigene `binary_sensor`-Entität je Port verfügbar. |
| **Portmodus-Umschaltung (Pin 4)** | Im IO-Link-Panel zwischen IO-Link, Digitalausgang, Digitaleingang und Deaktiviert wechseln – mit Vorschau und Bestätigung, da ein Wechsel einen angeschlossenen Sensor vom Port trennt. Im DO-Modus steht der Ausgangszustand als `switch`-Entität, im DI-Modus der Eingangszustand als `binary_sensor`-Entität zur Verfügung. |
| **Versionsanzeige** | Installierte Version direkt auf der Portübersicht sichtbar. Updates selbst zeigt HACS über seine eigene `update`-Entity an. |
| **Herstellerspezifische Kommandos** | Im Profil hinterlegte, feste Schreibkommandos (Index + Ganzzahlwert) für Aktionen, die nicht in der IODD stehen, z. B. eine Kalibrierung starten – direkt aus dem IO-Link-Panel senden. |

Die laufende Messwerterfassung liest die Geräte. Als Entity ausgewählte Herstellerparameter werden beim Start, nach jeder Änderung und stündlich gelesen. **Darüber hinaus erfolgen Schreibzugriffe nur bei einer ausdrücklich bestätigten Parameterwiederherstellung oder beim Setzen einer Parameter-`number`-Entity.** Master-Netzwerkeinstellungen werden durch diese Integration nicht eingerichtet; die IO-Link-Portbetriebsart (IO-Link/Digitalausgang/Digitaleingang/Deaktiviert) lässt sich seit 0.5.0 ausschließlich über die geprüfte Vorschau im IO-Link-Panel ändern, nie automatisch oder per Automation.

## Ein Blick ins IO-Link-Panel

**Die Anlage auf einen Blick:** Die Portübersicht zeigt den Master im Mittelpunkt, die angeschlossenen Sensoren und ihre aktuellen Messwerte. Ein Klick auf einen Port öffnet rechts die Gerätezuweisung, Bereich und Verwendungszweck sowie Prozesswerte, Herstellerparameter und Sicherungsfunktionen.

**Einmal anlegen, mehrfach verwenden:** In der Gerätebibliothek stehen mitgelieferte und eigene Profile gemeinsam bereit. Hersteller-IODDs lassen sich importieren; im Profileditor können Geräteinformationen, Bilder und die Übersetzung der Rohdaten ergänzt und getestet werden. Anschließend lässt sich dasselbe Profil an mehreren Ports auswählen.

## Unterstützte Geräte

| Gerät | Umfang | Erprobung |
|---|---|---|
| **ifm AL1350** | IoT-Master mit vier IO-Link-Ports | Zwei reale Master getestet |
| **ifm AL1351** | wie AL1350, graue Ausführung für die Lebensmittelindustrie | Implementiert; Hardwaretest ausstehend |
| **ifm AL1352** | IoT-Master mit acht IO-Link-Ports | Implementiert; Hardwaretest ausstehend |
| **ifm AL1353** | wie AL1352, graue Ausführung für die Lebensmittelindustrie | Implementiert; Hardwaretest ausstehend |
| **ifm PN7094** | Druck, Gerätestatus, OUT1/OUT2; Profile für Default und Status B | Status B an realen Sensoren geprüft |
| **ifm PN7096** | Druck, Gerätestatus, OUT1/OUT2; Profile für Default und Status B | Status B an realen Sensoren geprüft |
| **ifm LDH292** | Luftfeuchte, Temperatur, Gerätestatus | Implementiert; Hardwaretest ausstehend |
| **ifm PG1406** | Druck (-0,124…2,5 bar), Gerätestatus | Implementiert; Hardwaretest ausstehend |
| **ifm SM9000** | Durchfluss (5…300 l/min), Totalisator, Temperatur, OUT1/OUT2 | Implementiert; Hardwaretest ausstehend |
| **ifm SV4200** | Durchfluss (1,0…20,0 l/min), Temperatur, OUT1/OUT2 | Implementiert; Hardwaretest ausstehend |
| **ifm KQ1000** | Füllstand (Distanz), Gerätestatus, OUT1/OUT2/OUT3; Tankabgleich-Kommandos (leer/voll), Werksreset, Blinken | Implementiert; Hardwaretest ausstehend |
| **Speck BADU FlowSonic Plus** | Durchfluss, Temperatur, zwei Summenzähler und Zustandsflags | Reale Messwerte und Node-RED-Zuordnung geprüft |
| **Weitere IO-Link-Geräte** | IODD-Import oder eigenes JSON-Profil | Abhängig von Geräteformat und unterstützten Datentypen |

Der Tageswert **„Gefiltertes Wasservolumen heute“** kann aus einem Summenzähler mit einem Home-Assistant-Verbrauchszähler abgeleitet werden. Er ist kein separat gelieferter IO-Link-Prozesswert.

## Installation

### Über HACS

1. In HACS **Benutzerdefinierte Repositories** öffnen.
2. `https://github.com/100prznt/ha-iolink-master` als Kategorie **Integration** hinzufügen.
3. **IO-Link Master** herunterladen.
4. Home Assistant neu starten.

Das Repository wird als benutzerdefiniertes HACS-Repository verwendet; es ist nicht automatisch Bestandteil des HACS-Standardkatalogs. [HACS-Dokumentation](https://www.hacs.xyz/docs/faq/custom_repositories/)

### Manuell

Den Ordner `custom_components/iolink_master` aus diesem Repository oder dem Release-ZIP nach `/config/custom_components/iolink_master` kopieren und Home Assistant neu starten.

### Umstieg von Version 0.9.x oder älter

Ab 0.10.0 heißt die technische Domain `iolink_master` statt `ifm_iolink`. Home Assistant behandelt das als neue Integration, der Master muss deshalb einmal neu hinzugefügt werden. Portzuweisungen, Geräte, Entitäten mit ihren IDs, eigene Profile und Parametersicherungen werden dabei übernommen.

1. **Backup** von Home Assistant erstellen.
2. Die neue Version über HACS installieren.
3. Falls noch vorhanden, den Ordner `/config/custom_components/ifm_iolink` löschen. Den alten Eintrag unter **Geräte & Dienste** noch **nicht** löschen, aus ihm werden die Daten übernommen.
4. Home Assistant neu starten.
5. **Integration hinzufügen → IO-Link Master** wählen und denselben Master mit Adresse und Zugangsdaten eintragen.
6. Zuweisungen und Entitäten prüfen, danach den alten Eintrag löschen.

Die Adresse des Panels ändert sich von `/ifm_iolink` zu `/iolink_master`; eigene Links darauf müssen angepasst werden.

### Master und Sensoren einrichten

1. **Einstellungen → Geräte & Dienste → Integration hinzufügen → IO-Link Master** öffnen.
2. Das private Netzwerk durchsuchen oder die IoT-Adresse des Masters eingeben.
3. In der HA-Seitenleiste **IO-Link** öffnen.
4. Einen Port auswählen und ein passendes Geräteprofil zuweisen. Übereinstimmende Hersteller-/Gerätekennungen werden im Dropdown markiert.
5. Gerätebezeichnung und Verwendungszweck eintragen, den Home-Assistant-Bereich auswählen und speichern. Das Gerät wird diesem Bereich zugeordnet.
6. Die erzeugten Entitäten für eigene Dashboards und Automationen verwenden.

**Voraussetzungen:** Home Assistant ab 2025.7 als Mindestzielversion, erreichbarer IoT Core und passend konfigurierte IO-Link-Ports. Getestet wurde mit Home Assistant 2026.8.3. Verwaltung im IO-Link-Panel benötigt Administratorrechte. Netzsuche arbeitet innerhalb erreichbarer privater IPv4-Netze; bei VLANs kann die manuelle Adresse genutzt werden. Passwortzugriffe auf den Master erfordern HTTPS.

## Parametersicherung & Sensortausch

Unter **Parameterliste anzeigen → Alle Gerätedaten lesen → Lesen** werden alle Profilparameter abgefragt. Einzelne Parameter besitzen einen eigenen Lesen-Button.

Unter **Sensortausch & Sicherung** stehen die Aktionen in dieser Reihenfolge:

| Aktion | Bedeutung |
|---|---|
| **Parametersicherung erstellen** | Aktuelle Profilparameter lesen und eine vollständige Sicherung für diesen Port in HA speichern. |
| **Parametersicherung wiederherstellen** | Die gespeicherte Port-Sicherung prüfen und nach Vorschau und Bestätigung auf den angeschlossenen Sensor übertragen. |
| **Sicherung als JSON herunterladen** | Die gespeicherte Sicherung auf dem eigenen Computer ablegen. |
| **JSON-Sicherung wiederherstellen** | Eine vorhandene JSON-Datei auswählen und mit demselben Prüf- und Bestätigungsablauf verwenden. |
| **Protokoll herunterladen** | Ursprüngliche Werte, bestätigte Änderungen und Fehler des letzten Wiederherstellungsversuchs nachvollziehen. |

Beim Sensortausch müssen Gerätekennung und Profil passen; die Seriennummer des Ersatzgeräts darf von der ursprünglichen abweichen. Unterstützte schreibbare Parameter werden einzeln übertragen und zurückgelesen. Unveränderte Werte, reine Lesewerte und Systembefehle werden ausgelassen. Bei einem Fehler stoppt der Vorgang; bereits übertragene Werte bleiben bestehen. Das Protokoll dokumentiert den erreichten Stand, es gibt keinen automatischen Rollback.

Gesichert wird der **im Profil enthaltene Parameterumfang**, kein vollständiges Geräteabbild. Beim BADU sind derzeit drei verifizierte Format-/Einheitenparameter hinterlegt. Die automatische IO-Link-Data-Storage-Funktion des Masters ist davon unabhängig und wird hier nicht aktiviert. Details und Grenzen: [Technische Hinweise](docs/technical-notes.md).

## Eigene Geräte & IODD-Import

In der **Gerätebibliothek** eine Hersteller-IODD als ZIP oder XML importieren, die passende Variante auswählen und die Vorschau prüfen. Enthaltene Gerätebilder werden aus dem ZIP übernommen; eine einzelne XML-Datei liefert keine externen Bilddateien mit.

Der Import unterstützt unter anderem Ganzzahlen, Boolesche Werte, IEEE-754-Floats, einfache Records, Bitpositionen und statische Skalierungen. Nicht unterstützte oder uneindeutige Angaben werden als Hinweise angezeigt. Je nach Sensor kann eine Ergänzung des Profils erforderlich sein.

Ohne passende IODD lässt sich ein Gerät als **Unbekannt** zuweisen und eine Debug-Datei exportieren. Daraus kann ein eigenes JSON-Übersetzungsprofil entstehen, das sich direkt im IO-Link-Panel testen, mit Bild und Beschreibung versehen und anschließend mehreren Ports zuweisen lässt. Profile beschreiben die Datenübersetzung; sie enthalten keinen ausführbaren Python- oder JavaScript-Code. [Profilformat und Beispiele](docs/device-profiles.md)

### Eigene Kommandos definieren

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

## Entwicklung, Tests und Rückmeldungen

```sh
python -m pip install -r requirements-dev.txt
python -m pytest -q
python -m ruff check custom_components tests tests_ha scripts
python -m compileall -q custom_components
node --check custom_components/iolink_master/frontend/panel.js
```

Mit `python scripts/preview.py` startet eine lokale Oberflächen-Demo unter `http://127.0.0.1:8765/`. Sie arbeitet ausschließlich mit Beispielwerten. Das Installationspaket erstellt `python scripts/package.py`.

**252 automatisierte Tests** decken unter anderem Dekodierung, IODD-Import, API-Fehler und Wiederherstellungsprüfungen ab. Eine Wiederherstellung ohne Wertänderungen wurde an einem realen PN7094 geprüft; tatsächliche Änderungen und Fehlerfälle wurden bislang simuliert. [Prüfumfang](docs/validation.md)

Fehler, Erfahrungen mit AL1351, AL1352 und AL1353 und neue Sensorprofile sind als [GitHub-Issue](https://github.com/100prznt/ha-iolink-master/issues) willkommen. Bitte Modell, Firmware, Integrationsversion und den beobachteten Fehler nennen. Debug-Dateien und Sicherungen vor dem öffentlichen Hochladen auf private Bezeichnungen, Seriennummern und sonstige anlagenspezifische Angaben prüfen.

## Lizenz und Projekt

Der selbst erstellte Programmcode steht unter der [MIT-Lizenz](LICENSE). Herstellerbilder, IODD-Auszüge und Produktnamen behalten ihre jeweiligen Rechte. [Bild- und Quellenhinweise](docs/assets.md)

Dies ist eine unabhängige Community-Integration von **100prznt**, basierend auf der Arbeit von **JS-DE-Tech**, kein offizielles Produkt von ifm, Speck oder JUMO.
