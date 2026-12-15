# CrispLib I²C sensor snapshots on the 65C02

Run the ROM and watch the serial output for `SENSOR OK`. The program
reads five sensors and checks their color, current, motion, light, and
raw gas readings. It then tries an unused address to check that a failed
read clears the cached result.

Trace PB6 (SCL) and PB7 (SDA) from the W65C22 to the two level shifters.
The color, current, motion, and light sensors share the 3.3 V branch.
The SGP30 has its own 1.8 V branch.

[Wiring, device APIs, and source in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-workbenches.md)
