# SPI and I²C peripherals on micro:bit V2

In Sim mode, the MAX7219 lights an X and the SSD1306 shows the
framebuffer test pattern. The program also checks the MCP3008 voltage
channels, the BH1750 light reading, and the AS5600 angle. Open the
Controller's serial console for `BUS OK`.

P13 clocks SPI, P15 sends data, and P14 reads the ADC. P12 selects
the MAX7219 through a 5 V 74HCT245. P16 selects the 3.3 V ADC.
P0 and P1 run the separate 3.3 V I²C bus.
