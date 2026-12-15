# VEML7700 light sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the ambient and white light channels after the first integration period.

STM32F030 uses PA0 for SCL and PA1 for SDA. Both lines are pulled up to 3.3 V.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-sensor-cards.md)
