# SGP30-Gassensor

Starte die Firmware und öffne die serielle Konsole. Eine erfolgreiche Messung meldet `SENSOR OK` oder `SENSOR-OK` in CrispLogo. Lies die Rohsignale für Wasserstoff und Ethanol mit einer CRC-Prüfung je Wort.

STM32F030 verwendet PA0 für SCL und PA1 für SDA. Ein bidirektionaler Pegelwandler verbindet den 3,3-V-Bus mit dem 1,8-V-Sensor.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-sensor-cards.md)
