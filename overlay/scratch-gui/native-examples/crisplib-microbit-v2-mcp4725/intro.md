# MCP4725 DAC on Pico 2

Start the simulation. The firmware sets the DAC output to half of its 5 V reference. The serial console reports `I2C OK`.

micro:bit V2 uses P0 for SCL and P1 for SDA. A bidirectional level shifter connects the 3.3 V controller bus to the 5 V device.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-device-cards.md)
