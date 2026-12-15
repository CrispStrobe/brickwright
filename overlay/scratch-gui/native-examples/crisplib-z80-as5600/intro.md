# AS5600 angle sensor

Start the simulation and open the serial console. The raw and filtered angle measurements read 270 degrees. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

On the Z80 latch board, use CrispLib pin 14 for SCL and 15 for SDA. Both lines have 3.3 V pull-ups.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-device-cards.md)
