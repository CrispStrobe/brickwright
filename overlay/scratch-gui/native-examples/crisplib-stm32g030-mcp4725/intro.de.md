# MCP4725-DAC auf dem Pico 2

Starte die Simulation. Die Firmware stellt den DAC-Ausgang auf die Hälfte seiner 5-V-Referenz. Die serielle Konsole meldet `I2C OK`.

STM32G030 verwendet PA0 für SCL und PA1 für SDA. Ein bidirektionaler Pegelwandler verbindet den 3,3-V-Bus mit der 5-V-Peripherie.

[Verdrahtung, APIs und Firmware-Quelltext](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-device-cards.md)
