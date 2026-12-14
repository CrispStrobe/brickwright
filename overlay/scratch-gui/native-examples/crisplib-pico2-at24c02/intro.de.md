# AT24C02-EEPROM auf dem Pico 2

Starte die Simulation. Das Programm schreibt 91 an Adresse 7 und liest den Wert nach dem Schreibzyklus zurück. Die serielle Konsole meldet `BUS OK`.

GP5 ist SCL und GP4 ist SDA. Der Pegelwandler verbindet den 3,3-V-Bus mit der 5-V-Peripherie.

[Verdrahtung, APIs und Firmware-Quelltext](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-device-cards.md)
