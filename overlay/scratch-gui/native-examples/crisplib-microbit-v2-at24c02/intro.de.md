# AT24C02-EEPROM auf dem Pico 2

Starte die Simulation. Das Programm schreibt 91 an Adresse 7 und liest den Wert nach dem Schreibzyklus zurück. Die serielle Konsole meldet `I2C OK`.

micro:bit V2 verwendet P0 für SCL und P1 für SDA. Ein bidirektionaler Pegelwandler verbindet den 3,3-V-Bus mit der 5-V-Peripherie.

[Verdrahtung, APIs und Firmware-Quelltext](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-device-cards.md)
