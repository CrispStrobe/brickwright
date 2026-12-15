# SGP30-Gassensor

Starte die Firmware und öffne die serielle Konsole. Eine erfolgreiche Messung meldet `SENSOR OK` oder `SENSOR-OK` in CrispLogo. Lies die Rohsignale für Wasserstoff und Ethanol mit einer CRC-Prüfung je Wort.

Auf der Z80-Platine verwendet CrispLib Pin 14 für SCL und Pin 15 für SDA. Beide Busleitungen haben Pull-up-Widerstände nach 3,3 V. Ein bidirektionaler Pegelwandler verbindet den Bus mit dem 1,8-V-Sensor.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-sensor-cards.md)
