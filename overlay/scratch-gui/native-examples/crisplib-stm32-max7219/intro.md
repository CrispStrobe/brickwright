# MAX7219 LED matrix

Start the simulation and open the serial console. The initialized LED matrix shows an X. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

STM32F030 uses PA2 (SCK), PA3 (MOSI), PA5 (LOAD). The 74HCT245 translates the 3.3 V signals for the 5 V matrix.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-spi-device-cards.md)
