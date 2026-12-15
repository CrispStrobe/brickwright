# PCF8574 expander on 65C02/W65C22

Start the simulation. P2 turns on the LED and the input button changes the port value. The serial console reports `I2C OK`.

Use W65C22 PB6 for SCL and PB7 for SDA, CrispLib pins 14 and 15. Both lines have 5 V pull-ups.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-device-cards.md)
