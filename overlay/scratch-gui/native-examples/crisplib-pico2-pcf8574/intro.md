# PCF8574 expander on Pico 2

Start the simulation. P2 turns on the LED and the input button changes the port value. The serial console reports `BUS OK`.

GP5 is SCL and GP4 is SDA. The level shifter connects the 3.3 V bus to the 5 V peripheral.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-device-cards.md)
