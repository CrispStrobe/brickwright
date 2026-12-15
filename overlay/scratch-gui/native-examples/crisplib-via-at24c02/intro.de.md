# AT24C02-EEPROM auf dem 65C02/W65C22

Starte die Simulation. Das Programm schreibt 91 an Adresse 7 und liest den Wert nach dem Schreibzyklus zurück. Die serielle Konsole meldet `I2C OK`.

Verwende W65C22 PB6 für SCL und PB7 für SDA (CrispLib-Pins 14 und 15). Beide Leitungen haben Pull-ups nach 5 V.

[Verdrahtung, APIs und Firmware-Quelltext](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-device-cards.md)
