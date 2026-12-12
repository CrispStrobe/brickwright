# STM32F030 character LCD and I²C peripherals

Switch to **Sim mode**. The STM32F030 writes `CRISP` on the first
row of the character LCD and `OK` two columns in on the second. It also
lights the GPIO expander's LED, sets the clock seconds, puts the DAC at
three-quarters scale, and checks writable and write-protected EEPROMs.

The board uses PA0 for SCL and PA1 for SDA. A bidirectional level shifter
connects the 3.3 V controller to the 5 V peripherals.
[CrispLib wiring, APIs and five language examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-peripherals.md)
