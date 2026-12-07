# CrispLib SPI and I²C on the 65C02

## What you see

Run the ROM to draw a cross on the MAX7219 LED matrix and write
pixels on the SSD1306 OLED. The firmware also checks the ADC,
light sensor, and magnetic angle sensor.

## Try this

- Inspect PB0 through PB4 on the VIA. Follow the clock and data wires
  to the ADC and the 5 V level translator for the LED matrix.
- Look for the two I²C pull-ups on PB6 and PB7.
- Open the example for another language to run a different ROM on
  the same wiring.

## What is going on

The SPI devices share clock and data out, with a separate active-low
chip select for each device. The I²C devices share a separate pair of
open-drain lines. The VIA's address decoder mirrors its registers
from $6000 to $7FFF, so both the Eater and G-Pascal ROMs address the
same VIA. The Eater examples report through the ACIA. The ACK
examples send their report through VIA PA1, which the command-line
replay decodes.

[Wiring, editable language sources, and ROM builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-sensors.md)
