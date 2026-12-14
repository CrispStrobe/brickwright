# MCP3008 ADC

Start the simulation and open the serial console. The program compares channel and differential readings from a pair of resistor dividers. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

Use 5 V for VDD and VREF. The latch drives SCK, MOSI, and CS on Q0, Q1, and Q3. The port $41 buffer reads MISO on bit 2.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-device-cards.md)
