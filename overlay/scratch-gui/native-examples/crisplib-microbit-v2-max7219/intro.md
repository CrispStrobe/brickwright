# MAX7219 LED matrix

Start the simulation and open the serial console. The initialized LED matrix shows an X. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

micro:bit V2 uses P13 (SCK), P15 (MOSI), P12 (LOAD). The 74HCT245 translates the 3.3 V signals for the 5 V matrix.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-spi-device-cards.md)
