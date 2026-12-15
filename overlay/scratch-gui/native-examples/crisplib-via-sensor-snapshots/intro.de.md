# CrispLib I²C-Sensormessungen am 65C02

Starte das ROM und warte im seriellen Monitor auf `SENSOR OK`. Das
Programm liest fünf Sensoren aus und prüft Farb-, Strom-, Bewegungs-,
Licht- und Gasrohwerte. Danach prüft es mit einer unbelegten Adresse,
ob ein fehlgeschlagener Lesezugriff den Zwischenspeicher leert.

Verfolge PB6 (SCL) und PB7 (SDA) vom W65C22 zu den Pegelwandlern.
Farb-, Strom-, Bewegungs- und Lichtsensor teilen sich den 3,3-V-Zweig.
Der SGP30 hängt am eigenen 1,8-V-Zweig.

[Verdrahtung, Gerätefunktionen und Quellcode in allen fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-workbenches.md)
