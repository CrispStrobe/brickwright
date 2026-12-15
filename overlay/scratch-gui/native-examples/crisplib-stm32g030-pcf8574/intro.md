# PCF8574 expander on Pico 2

Start the simulation. P2 turns on the LED and the input button changes the port value. The serial console reports `I2C OK`.

STM32G030 uses PA0 for SCL and PA1 for SDA. A bidirectional level shifter connects the 3.3 V controller bus to the 5 V device.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-device-cards.md)
