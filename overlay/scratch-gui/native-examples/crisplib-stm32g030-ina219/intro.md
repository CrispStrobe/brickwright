# INA219 current monitor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the shunt and bus registers with the bench load connected.

STM32G030 uses PA0 for SCL and PA1 for SDA. Both lines are pulled up to 3.3 V.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-sensor-cards.md)
