# MPU6050-Bewegungssensor

Starte die Firmware und öffne die serielle Konsole. Eine erfolgreiche Messung meldet `SENSOR OK` oder `SENSOR-OK` in CrispLogo. Lies Beschleunigungs- und Gyroskopwerte in einer gemeinsamen Übertragung.

Auf der Z80-Platine verwendet CrispLib Pin 14 für SCL und Pin 15 für SDA. Beide Busleitungen haben Pull-up-Widerstände nach 3,3 V.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-sensor-cards.md)
