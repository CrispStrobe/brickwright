# VEML7700 light sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK`, `SENSOR-OK` in CrispLogo, or `SENSOR 0` in ACK EM BASIC. Read the ambient and white light channels after the first integration period.

Pico 2 uses GP5 for SCL and GP4 for SDA. Both lines are pulled up to 3.3 V.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-sensor-cards.md)
