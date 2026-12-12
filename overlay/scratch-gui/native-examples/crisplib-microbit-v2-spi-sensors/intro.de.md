# SPI- und I²C-Peripherie am micro:bit V2

Im Simulationsmodus zeigt der MAX7219 ein X und das SSD1306 ein
Testmuster. Das Programm prüft außerdem die Spannungskanäle des MCP3008,
den BH1750-Lichtwert und den AS5600-Winkel. In der seriellen Konsole
des Controllers erscheint `BUS OK`.

P13 ist der SPI-Takt, P15 sendet Daten und P14 liest den ADC.
P12 wählt den MAX7219 über einen 74HCT245 mit 5 V. P16 wählt den
ADC mit 3,3 V. P0 und P1 bilden den separaten I²C-Bus mit 3,3 V.
