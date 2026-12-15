# AT24C02 EEPROM on 65C02/W65C22

Start the simulation. The program writes 91 at address 7, then reads it back after the write cycle. The serial console reports `I2C OK`.

Use W65C22 PB6 for SCL and PB7 for SDA, CrispLib pins 14 and 15. Both lines have 5 V pull-ups.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-device-cards.md)
