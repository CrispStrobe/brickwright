# SPI und I²C auf dem STM32F030

Wechsle in den **Simulationsmodus**. Der STM32 zeichnet ein X auf die MAX7219-Matrix, liest den MCP3008, misst die Beleuchtungsstärke mit dem BH1750 und den Winkel mit dem AS5600 und zeichnet auf dem SSD1306. Bei Erfolg gibt USART1 **BUS OK** oder **BUS-OK** aus.

Die I²C-Bausteine und der ADC arbeiten mit 3,3 V. Der 74HCT245 hebt die Takt-, Daten- und Auswahlsignale der Matrix auf 5 V an.

[Verdrahtung, Build-Anleitung und Quellcode für fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32f030-spi-sensors.md)
