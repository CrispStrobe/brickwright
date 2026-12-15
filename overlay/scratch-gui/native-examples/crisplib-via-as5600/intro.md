# AS5600 angle sensor

Start the simulation and open the serial console. The raw and filtered angle measurements read 270 degrees. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

Use VIA PB6 for SCL and PB7 for SDA, CrispLib pins 14 and 15. Both lines have 3.3 V pull-ups.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-device-cards.md)
