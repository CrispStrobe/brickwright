# MCP4725 DAC on Pico 2

Start the simulation. The firmware sets the DAC output to half of its 5 V reference. The serial console reports `BUS OK`.

GP5 is SCL and GP4 is SDA. The level shifter connects the 3.3 V bus to the 5 V peripheral.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-device-cards.md)
