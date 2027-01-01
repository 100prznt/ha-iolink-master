# Mitgelieferte Geräteprofile

Diese Profile bringt die Integration mit. Welches zu einem Gerät passt, erkennt sie an Vendor-ID und Device-ID. Den Stand der Hardwaretests zeigt die [README](../README.md#unterstützte-geräte).

## Druck

| Bild | Profil | Beschreibung | Vendor-ID | Device-ID |
|:---:|---|---|---:|---:|
| <img src="../custom_components/iolink_master/frontend/images/pn7094.svg" alt="ifm PN7094 · Status B" height="110"> | [**ifm PN7094 · Status B**](../custom_components/iolink_master/profiles/pn7094.json) | Drucksensor für −1…10 bar. Liefert Druck, Gerätestatus und die Schaltzustände OUT1 und OUT2. | 310 | 601 |
| <img src="../custom_components/iolink_master/frontend/images/pn7094.svg" alt="ifm PN7094 · Default" height="110"> | [**ifm PN7094 · Default**](../custom_components/iolink_master/profiles/pn7094_default.json) | Derselbe Sensor im Kommunikationsprofil Default, mit eigener Device-ID. Liefert Druck, OUT1 und OUT2, aber keinen Gerätestatus. | 310 | 403 |
| <img src="../custom_components/iolink_master/frontend/images/pn7096.svg" alt="ifm PN7096 · Status B" height="110"> | [**ifm PN7096 · Status B**](../custom_components/iolink_master/profiles/pn7096.json) | Drucksensor für 0…2,5 bar. Liefert Druck, Gerätestatus und die Schaltzustände OUT1 und OUT2. | 310 | 602 |
| <img src="../custom_components/iolink_master/frontend/images/pn7096.svg" alt="ifm PN7096 · Default" height="110"> | [**ifm PN7096 · Default**](../custom_components/iolink_master/profiles/pn7096_default.json) | Derselbe Sensor im Kommunikationsprofil Default, mit eigener Device-ID. Liefert Druck, OUT1 und OUT2, aber keinen Gerätestatus. | 310 | 404 |
| <img src="../custom_components/iolink_master/frontend/images/pg1406.svg" alt="ifm PG1406" height="110"> | [**ifm PG1406**](../custom_components/iolink_master/profiles/ifm_pg1406.json) | Elektronisches Manometer für −0,124…2,5 bar, G 1/2. Liefert Druck, Gerätestatus und die Schaltsignale SSC1.1 und SSC1.2. Mit eigener Dashboard-Karte. | 310 | 1877 |

## Durchfluss

| Bild | Profil | Beschreibung | Vendor-ID | Device-ID |
|:---:|---|---|---:|---:|
| <img src="../custom_components/iolink_master/frontend/images/sm9000.svg" alt="ifm SM9000" width="110"> | [**ifm SM9000**](../custom_components/iolink_master/profiles/ifm_sm9000.json) | Magnetisch-induktiver Durchflusssensor für 5…300 l/min, G 2. Liefert Durchfluss, Totalisator, Temperatur, OUT1 und OUT2. Mit eigener Dashboard-Karte. | 310 | 391 |
| <img src="../custom_components/iolink_master/frontend/images/sv4200.svg" alt="ifm SV4200" height="110"> | [**ifm SV4200**](../custom_components/iolink_master/profiles/ifm_sv4200_0.json) | Strömungssensor für 1…20 l/min, G 1/2. Liefert Durchfluss, Temperatur, OUT1 und OUT2. | 310 | 484 |
| <img src="../custom_components/iolink_master/frontend/images/badu-flowsonic-plus.svg" alt="Speck BADU FlowSonic Plus" width="110"> | [**Speck BADU FlowSonic Plus**](../custom_components/iolink_master/profiles/badu_flowsonic_plus.json) | Ultraschall-Durchflussmesser für den Poolkreislauf. Liefert Durchfluss, Wassertemperatur, zwei Summenzähler und Zustandsmeldungen. | 839 | 1599537 |

## Füllstand, Feuchte und Temperatur

| Bild | Profil | Beschreibung | Vendor-ID | Device-ID |
|:---:|---|---|---:|---:|
| <img src="../custom_components/iolink_master/frontend/images/kq1000.svg" alt="ifm KQ1000" height="110"> | [**ifm KQ1000**](../custom_components/iolink_master/profiles/ifm_kq1000.json) | Kapazitiver Füllstandssensor. Liefert Füllstand (Distanz), Gerätestatus und OUT1 bis OUT3. Mit Kommandos für den Leer- und Vollabgleich. | 310 | 924 |
| <img src="../custom_components/iolink_master/frontend/images/ldh292.svg" alt="ifm LDH292" height="110"> | [**ifm LDH292**](../custom_components/iolink_master/profiles/ifm_ldh292.json) | Luftfeuchtesensor für den Schaltschrank, 0…100 % relative Feuchte und −40…80 °C. Liefert Luftfeuchte, Temperatur und Gerätestatus. | 310 | 1337 |

## Ein- und Ausgänge

| Bild | Profil | Beschreibung | Vendor-ID | Device-ID |
|:---:|---|---|---:|---:|
| <img src="../custom_components/iolink_master/frontend/images/al5121.svg" alt="ifm AL5121" height="110"> | [**ifm AL5121**](../custom_components/iolink_master/profiles/ifm_al5121.json) | E/A-Modul mit 16 digitalen Kanälen für den Schaltschrank. Jeder Kanal dient als Eingang oder nach Freigabe im Panel als Ausgang. Mit eigener Dashboard-Karte. | 310 | 1832 |

Dein Gerät ist nicht dabei? Importiere seine IODD-Datei im Panel oder schreibe ein [eigenes Profil](device-profiles.md). Woher die Bilder stammen, steht unter [Quellen und Bilder](assets.md).
