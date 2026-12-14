# Z80/CP/M HD44780 20×4

Run the simulation to write to all four rows of the 20×4 LCD. The PCF8574 backpack uses I²C address 0x27. The output latch at 0x40 drives open-drain SCL and SDA. The input buffer at 0x41 reads both lines.

[CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/hd44780.md)
