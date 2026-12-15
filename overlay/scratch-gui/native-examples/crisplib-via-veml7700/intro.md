# VEML7700 light sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the ambient and white light channels after the first integration period.

W65C22 PB6 is SCL (CrispLib pin 14) and PB7 is SDA (pin 15). A bidirectional shifter connects the 5 V VIA bus to the 3.3 V sensor.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-sensor-cards.md)
