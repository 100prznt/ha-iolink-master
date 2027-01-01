# Quellen und Bilder

Die Quellen wurden vom Nutzer für dieses Projekt bereitgestellt. Herstellerbilder und Marken bleiben Eigentum der jeweiligen Rechteinhaber.

| Verwendung | Quelle |
|---|---|
| Abbildungen AL1350 bis AL1353 | eigene, vereinfachte Vektorgrafiken (`al1350.svg` bis `al1353.svg`) ohne Herstellerlogo |
| Abbildung SM9000 (`sm9000.svg`) | eigene, vereinfachte Vektorgrafik nach der Maßzeichnung im Datenblatt `SM9000-01`, ohne Herstellerlogo |
| Abbildungen PN7094 und PN7096 (`pn7094.svg`, `pn7096.svg`) | eigene, vereinfachte Vektorgrafiken nach der CAD-Zeichnung `500_0139`, den Datenblättern `PN7094-02` und `PN7096-02` und der Betriebsanleitung `11420492`, ohne Herstellerlogo |
| Abbildung LDH292 (`ldh292.svg`) | eigene, vereinfachte Vektorgrafik nach der CAD-Zeichnung `160_0067` und der Maßzeichnung im Datenblatt `LDH292-00`, ohne Herstellerlogo |
| Abbildung PG1406 (`pg1406.svg`) | eigene, vereinfachte Vektorgrafik nach der CAD-Zeichnung `500_0216`, dem Datenblatt `PG1406-00` und der Betriebsanleitung `11616678 / 01`, ohne Herstellerlogo |
| Abbildung SV4200 (`sv4200.svg`) | eigene, vereinfachte Vektorgrafik nach der CAD-Zeichnung `300_0219`, dem Datenblatt `SV4200-00` und der Betriebsanleitung `11654936 / 00`, ohne Herstellerlogo |
| Abbildung KQ1000 (`kq1000.svg`) | eigene, vereinfachte Vektorgrafik nach der CAD-Zeichnung `100_0982` und dem Datenblatt `KQ1000-00`, LED-Positionen teils nach dem Produktbild, ohne Herstellerlogo |
| Abbildung AL5121 (`al5121.svg`) | eigene, vereinfachte Vektorgrafik nach der CAD-Zeichnung `Z_2027` und der Betriebsanleitung `11682464 / 01`, ohne Herstellerlogo |
| Logo der Integration (`brand/icon.png`, `frontend/images/logo.svg`) | eigene Zeichnung einer M12-Buchse, ohne Hersteller- oder IO-Link-Logo |
| Screenshot `images/panel-dark.png` | eigene Aufnahme der Demo mit Beispieldaten; zeigt Sensorbilder aus den mitgelieferten Profilen |
| Screenshots `images/card-dark.png`, `images/sm9000-dark.png`, `images/al5121-dark.png`, `images/pg1406-dark.png` | eigene Aufnahmen der Dashboard-Karten mit Beispieldaten |
| Symbole im Panel (Meldungen, Pfeile) | Material Design Icons, [Pictogrammers](https://pictogrammers.com/), Apache-Lizenz 2.0 |
| PN7094/PN7096 Status B, Originalbilder und Parameter | ifm IODD `000259` / `00025A`, Stand 2019-03-07 |
| AL5121, Prozessdaten und Parameter | ifm IODD `000728`, Stand 2026-01-08 |
| PN7094 Default | ifm IODD `000193`, Stand 2017-11-22 |
| PN7096 Default | ifm IODD `000194`, Stand 2014-09-09 |
| Abbildung BADU FlowSonic Plus (`badu-flowsonic-plus.svg`) | eigene, vereinfachte Vektorgrafik nach den Maßzeichnungen in der BADU-Betriebsanleitung 07/2025 und im JUMO-Typenblatt 406051 (DN 50), ohne Herstellerlogo |
| Bisheriges Bild `badu-flowsonic-plus.png` | vom Nutzer bereitgestelltes Originalbild, im mitgelieferten Profil nicht mehr verwendet |
| JUMO-Produktfamilienbild für importierte JUMO-Varianten | `JUMO-flowTRANS_US-20220908-IODD1.1.zip` |
| BADU-Betriebsinformationen | `BTA_BADU FlowSonic, FlowSonic-_DE-EN_03-2025.pdf`, Inhalt DE 01/2025 |
| BADU-Messwerte und Statuszuordnung | bereitgestellter und vom Nutzer bestätigter Node-RED-Flow |

Die JUMO-Datei enthält 25 Geräte-IDs mit je zwei Prozessdatenformaten. `0x186831` ist nicht darunter. Die Testdaten für die JUMO-Importlogik beschreiben ausdrücklich `0x186031` und werden nicht als exakte BADU-IODD ausgegeben.

`tests/fixtures` enthält relevante Auszüge der bereitgestellten ifm-IODDs sowie eine JUMO-Variante zum Prüfen des Imports. Die ursprünglichen privaten Flow-Dateien, IP-Adressen und Seriennummern werden nicht mit dem Installationspaket verteilt.

- Die MIT-Lizenz gilt für den selbst erstellten Programmcode. Herstellerbilder und IODD-Auszüge werden dadurch nicht unter MIT neu lizenziert. Für eine Weiterverwendung gelten die Rechte der jeweiligen Urheber.
