# MAX7219 LED matrix

Start the simulation and open the serial console. The initialized LED matrix shows an X. A successful run prints `BUS OK`, `BUS-OK` in CrispLogo, or `BUS 0` in ACK EM BASIC.

Pico 2 uses GP18 (SCK), GP19 (MOSI), GP17 (LOAD). The 74HCT245 translates the 3.3 V signals for the 5 V matrix.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-spi-device-cards.md)
