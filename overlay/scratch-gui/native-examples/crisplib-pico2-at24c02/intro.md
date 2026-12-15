# AT24C02 EEPROM on Pico 2

Start the simulation. The program writes 91 at address 7, then reads it back after the write cycle. The serial console reports `BUS OK`.

GP5 is SCL and GP4 is SDA. The level shifter connects the 3.3 V bus to the 5 V peripheral.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-device-cards.md)
