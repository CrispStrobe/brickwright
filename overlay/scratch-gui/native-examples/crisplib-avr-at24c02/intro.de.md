# AT24C02-EEPROM auf dem Pico 2

Starte die Simulation. Das Programm schreibt 91 an Adresse 7 und liest den Wert nach dem Schreibzyklus zurück. Die serielle Konsole meldet `I2C OK`.

Uno und klassischer Nano verwenden A5 für SCL und A4 für SDA. Beide Leitungen haben Pull-ups nach 5 V.

[Verdrahtung, APIs und Firmware-Quelltext](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-i2c-device-cards.md)
