# SPI and I²C on STM32F030

Switch to **Sim mode**. The STM32 writes an X to the MAX7219 matrix, samples the MCP3008, reads light from the BH1750 and angle from the AS5600, and draws on the SSD1306. A passing run prints **BUS OK** or **BUS-OK** over USART1.

The I²C devices and ADC use 3.3 V. The 74HCT245 translates the matrix clock, data, and select to 5 V.

[Wiring, build commands, and source in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32f030-spi-sensors.md)
