# STM32G030 sensor snapshots

Switch to **Sim mode**. The STM32G030 reads the TCS34725 color sensor,
INA219 current monitor, MPU6050 motion sensor, VEML7700 light sensor,
and SGP30 air-quality sensor. The firmwares check each response against
the bench inputs, then report `SENSOR OK` over USART1.

PA0 is SCL and PA1 is SDA. Both lines use 4.7 kΩ pull-ups to 3.3 V.
The SGP30 represents a breakout with a regulator and I²C level translation.
[CrispLib wiring, sensor API and five language examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/i2c-sensor-snapshots.md#native-stm32-sensor-firmware)
