# AT24C02 EEPROM on Pico 2

Start the simulation. The program writes 91 at address 7, then reads it back after the write cycle. The serial console reports `I2C OK`.

Uno and classic Nano use A5 for SCL and A4 for SDA. Both lines have pull-ups to 5 V.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-i2c-device-cards.md)
