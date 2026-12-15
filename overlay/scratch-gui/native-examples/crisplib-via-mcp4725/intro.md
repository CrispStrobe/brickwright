# MCP4725 DAC on 65C02/W65C22

Start the simulation. The firmware sets the DAC output to half of its 5 V reference. The serial console reports `I2C OK`.

Use W65C22 PB6 for SCL and PB7 for SDA, CrispLib pins 14 and 15. Both lines have 5 V pull-ups.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-device-cards.md)
