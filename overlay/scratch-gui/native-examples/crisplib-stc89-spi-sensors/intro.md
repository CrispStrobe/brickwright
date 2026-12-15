# CrispLib SPI and I²C peripherals on STC89

Start the simulation. The MAX7219 lights the four corner LEDs and the
SSD1306 draws a short column at its right edge. The program also
checks an ADC input, the light reading, and the magnetic angle.

The SPI devices share clock and data out. The matrix select is on
P1.5 and the ADC select is on P1.0. P1.6 and P1.7 connect to the
separate I²C branch through a level shifter.

[Wiring, language examples, and device APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-workbenches.md)
