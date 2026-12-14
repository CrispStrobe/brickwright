# MPU6050-Bewegungssensor

Starte die Firmware und öffne die serielle Konsole bei 9600 Baud. Eine erfolgreiche Messung meldet `SENSOR OK` oder `SENSOR-OK` in CrispLogo. Lies Beschleunigungs- und Gyroskopwerte in einer gemeinsamen Übertragung.

Uno und klassischer Nano verwenden A5 für SCL und A4 für SDA. Ein bidirektionaler Pegelwandler verbindet den 5-V-Bus mit dem 3,3-V-Sensor.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-i2c-sensor-cards.md)
