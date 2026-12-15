# MAX7219 LED matrix

Start the simulation and open the serial console. The initialized LED matrix shows an X. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

Use the 5 V rail. The latch at port $40 drives SCK on Q0, MOSI on Q1, and LOAD on Q2.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-device-cards.md)
