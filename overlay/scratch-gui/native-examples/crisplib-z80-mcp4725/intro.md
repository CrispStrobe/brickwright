# MCP4725 DAC on Z80/CP/M

Start the simulation. The firmware sets the DAC output to half of its 5 V reference. The serial console reports `I2C OK`.

On the Z80 latch board, use CrispLib pin 14 for SCL and 15 for SDA. Both bus lines have 5 V pull-ups.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-device-cards.md)
