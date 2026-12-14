# BH1750 light sensor

Start the simulation and open the serial console. The two bytes form the value 40,000 lux. A successful run prints `BUS OK` or `BUS-OK` in CrispLogo.

STM32G030 uses PA0 for SCL and PA1 for SDA. Both lines are pulled up to 3.3 V.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-sensor-cards.md)
