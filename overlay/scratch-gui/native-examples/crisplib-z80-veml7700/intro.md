# VEML7700 light sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the ambient and white light channels after the first integration period.

On the Z80 latch board, use CrispLib pin 14 for SCL and 15 for SDA. Both bus lines have 3.3 V pull-ups.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-sensor-cards.md)
