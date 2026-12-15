# VEML7700 light sensor

Run the firmware and open the serial console at 9600 baud. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the ambient and white light channels after the first integration period.

Uno and classic Nano use A5 for SCL and A4 for SDA. A bidirectional level shifter connects the 5 V controller bus to the 3.3 V sensor.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-i2c-sensor-cards.md)
