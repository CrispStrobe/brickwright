# CrispLib I²C-Sensormessungen am STC89

Starte die Simulation und öffne den seriellen Monitor. Das Programm
liest Farb-, Strom-, Beschleunigungs-, Licht- und Gasrohwerte. Es prüft
einen Messwert pro Gerät und meldet anschließend `SENSOR OK`.

Verfolge P1.6 (SCL) und P1.7 (SDA) zu den Pegelwandlern. Vier Sensoren
teilen sich den 3,3-V-Zweig. Der SGP30 hat einen eigenen 1,8-V-Zweig.

[Schaltplan, Quellcode und Geräte-APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-workbenches.md)
