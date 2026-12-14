# AT24C02-EEPROM auf dem Z80/CP/M

Starte die Simulation. Das Programm schreibt 91 an Adresse 7 und liest den Wert nach dem Schreibzyklus zurück. Die serielle Konsole meldet `I2C OK`.

Auf der Z80-Platine verwendet CrispLib Pin 14 für SCL und Pin 15 für SDA. Beide Busleitungen haben Pull-up-Widerstände nach 5 V.

[Verdrahtung, APIs und Firmware-Quelltext](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-device-cards.md)
