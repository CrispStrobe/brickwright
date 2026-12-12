# Read clear light with the TCS34725 on STM32G030

Switch to **Sim mode** and open the **Controller** pane. The program
starts the color sensor, reads its clear-light channel, and reports
`SENSOR OK` when the result matches the fixture's 50,000 counts.

The quick start shows device operations for initialization and reading
instead of I²C registers. PA0 is SCL and PA1 is SDA. The TCS34725 uses
address `0x29` on the 3.3 V bus.
[Source and usage in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/peripheral-apis.md#quick-start-with-the-tcs34725)
