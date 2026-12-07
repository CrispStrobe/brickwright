## What you see

Run the selected CP/M program by selecting **Sim mode** (▶). The MAX7219 displays a diamond and the SSD1306 draws a small pattern. The serial console prints `BUS OK` after the program checks the MCP3008 voltage readings, the BH1750 light reading, and the AS5600 angle and magnet status.

## What is going on

The Z80 writes SPI data and clock signals through the latch at port `$40`. Two latch outputs pull the I²C lines low through transistors. The buffer at port `$41` reads the I²C lines and the SPI response. Two 32 KiB SRAM chips cover the Z80 address space. The debugger provides the CP/M console calls for the loaded `.COM` program.

[Wiring, API and editable source in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-sensors.md)
