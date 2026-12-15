# MCP3008 ADC

Start the simulation and open the serial console. The program compares channel and differential readings from a pair of resistor dividers. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

Use VIA PB0 for SCK, PB1 for MOSI, PB3 for CS, and PB4 for MISO. The VIA, VDD and VREF use 3.3 V.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-device-cards.md)
