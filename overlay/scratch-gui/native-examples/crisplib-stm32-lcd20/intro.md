# Write text on a 20×4 LCD with STM32F030

Switch to **Sim mode**. The program initializes the LCD, clears it, and
writes four short strings at different positions. The last line places
`EDGE!` in the rightmost five columns.

PA0 is SCL and PA1 is SDA. The PCF8574 backpack is at `0x27` on the 5 V
side of the bidirectional I²C level shifter.
[CrispLib LCD API and examples in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-lcd20.md)
