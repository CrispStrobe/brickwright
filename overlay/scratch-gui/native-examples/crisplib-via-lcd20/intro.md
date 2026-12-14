# 65C02 HD44780 20×4

Run the simulation to write to all four rows of the 20×4 LCD. The PCF8574 backpack uses I²C address 0x27. The W65C22 drives SCL on PB6 and SDA on PB7. The firmware and serial console use the matching Eater or G-Pascal memory map.

[CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/hd44780.md)
