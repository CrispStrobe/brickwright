# MAX7219 LED matrix

Start the simulation and open the serial console. The initialized LED matrix shows an X. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

Use VIA PB0 for SCK, PB1 for MOSI, and PB2 for LOAD. The 5 V 74HCT245 translates the 3.3 V VIA outputs for the matrix.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-device-cards.md)
