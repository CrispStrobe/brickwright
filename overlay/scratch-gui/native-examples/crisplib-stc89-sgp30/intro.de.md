# SGP30-Gassensor

Starte die Firmware und öffne die serielle Konsole bei 9600 Baud. Eine erfolgreiche Messung meldet `SENSOR OK`, `SENSOR-OK` in CrispLogo oder `SENSOR 0` in ACK EM BASIC. Lies die Rohsignale für Wasserstoff und Ethanol mit einer CRC-Prüfung je Wort.

P1.6 ist SCL und P1.7 ist SDA. Ein bidirektionaler Pegelwandler verbindet den 5-V-Controller-Bus mit dem Sensor bei 1,8 V.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-sensor-snapshots.md)
