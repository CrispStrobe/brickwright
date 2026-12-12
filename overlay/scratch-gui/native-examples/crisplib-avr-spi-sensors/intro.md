# SPI and I²C peripherals on Uno and Nano

Choose Arduino Uno or classic Nano and start Sim mode. The MAX7219 matrix
draws an X and the SSD1306 lights a pixel pattern. The firmware reads an
MCP3008 ADC on SPI and samples a BH1750 light sensor and an AS5600 magnetic
angle sensor on I²C. It reports `BUS OK` on serial after the checks pass.

[Wiring, device APIs and firmware builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-spi-sensors.md)
