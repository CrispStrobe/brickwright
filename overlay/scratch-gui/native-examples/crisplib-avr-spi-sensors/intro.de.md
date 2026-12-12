# SPI- und I²C-Peripherie am Uno und Nano

Wähle Arduino Uno oder den klassischen Nano und starte den Simulationsmodus.
Die MAX7219-Matrix zeigt ein X und das SSD1306 zeigt ein Pixelmuster. Die
Firmware liest den MCP3008 über SPI sowie den BH1750-Lichtsensor und den
AS5600-Winkelsensor über I²C. Nach erfolgreichen Prüfungen gibt sie
`BUS OK` an der seriellen Schnittstelle aus.

[Verdrahtung, Geräte-APIs und Firmware-Build](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-spi-sensors.md)
