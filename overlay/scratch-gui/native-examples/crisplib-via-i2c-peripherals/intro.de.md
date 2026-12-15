# CrispLib I²C-Peripherie am 65C02

Starte das ROM. Der Port-Expander schaltet die gelbe LED ein, das LCD
zeigt `CRISP` und `OK` in zwei Zeilen, und der DAC liefert 3,75 V.
Das Programm prüft auch die Minuten der Echtzeituhr und beide EEPROMs.
Nur der beschreibbare EEPROM soll das gesendete Byte speichern.

Verfolge PB6 (SCL) und PB7 (SDA) vom W65C22 zu den Geräten. Zwei
Pull-up-Widerstände ziehen die Leitungen zwischen Übertragungen auf 5 V.

[Verdrahtung, Gerätefunktionen und Quellcode in allen fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-workbenches.md)
