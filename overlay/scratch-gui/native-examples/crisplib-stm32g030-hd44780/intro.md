# HD44780 16×2 display on Pico 2

Start the simulation. The first line shows HI. The second shows OK starting at the third column. The serial console reports `I2C OK`.

STM32G030 uses PA0 for SCL and PA1 for SDA. A bidirectional level shifter connects the 3.3 V controller bus to the 5 V device.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-device-cards.md)
