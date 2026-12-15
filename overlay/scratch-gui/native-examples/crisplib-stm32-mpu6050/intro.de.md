# MPU6050-Bewegungssensor

Starte die Firmware und öffne die serielle Konsole. Eine erfolgreiche Messung meldet `SENSOR OK` oder `SENSOR-OK` in CrispLogo. Lies Beschleunigungs- und Gyroskopwerte in einer gemeinsamen Übertragung.

STM32F030 verwendet PA0 für SCL und PA1 für SDA. Beide Leitungen haben Pull-ups nach 3,3 V.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-sensor-cards.md)
