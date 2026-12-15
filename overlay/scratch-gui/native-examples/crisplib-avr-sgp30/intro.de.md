# SGP30-Gassensor

Starte die Firmware und öffne die serielle Konsole bei 9600 Baud. Eine erfolgreiche Messung meldet `SENSOR OK` oder `SENSOR-OK` in CrispLogo. Lies die Rohsignale für Wasserstoff und Ethanol mit einer CRC-Prüfung je Wort.

Uno und klassischer Nano verwenden A5 für SCL und A4 für SDA. Ein bidirektionaler Pegelwandler verbindet den 5-V-Bus mit dem 1,8-V-Sensor.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-i2c-sensor-cards.md)
