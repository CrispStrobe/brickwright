# VEML7700 light sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the ambient and white light channels after the first integration period.

micro:bit V2 uses P0 for SCL and P1 for SDA. Both lines are pulled up to 3.3 V.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-sensor-cards.md)
