# SGP30-Gassensor

Starte die Firmware und öffne die serielle Konsole. Eine erfolgreiche Messung meldet `SENSOR OK`, `SENSOR-OK` in CrispLogo oder `SENSOR 0` in ACK EM BASIC. Lies die Rohsignale für Wasserstoff und Ethanol mit einer CRC-Prüfung je Wort.

Pico 2 verwendet GP5 für SCL und GP4 für SDA. Ein bidirektionaler Pegelwandler verbindet den 3,3-V-Bus mit dem 1,8-V-Sensor.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-sensor-cards.md)
