# MPU6050-Bewegungssensor

Starte die Firmware und öffne die serielle Konsole. Eine erfolgreiche Messung meldet `SENSOR OK` oder `SENSOR-OK` in CrispLogo. Lies Beschleunigungs- und Gyroskopwerte in einer gemeinsamen Übertragung.

W65C22 PB6 ist SCL (CrispLib-Pin 14), PB7 ist SDA (Pin 15). Ein bidirektionaler Pegelwandler verbindet den 5-V-Bus mit dem 3,3-V-Sensor.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-sensor-cards.md)
