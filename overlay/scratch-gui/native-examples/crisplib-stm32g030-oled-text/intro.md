# Draw text on an SSD1306 OLED

Switch to **Sim mode**. The display shows **CRISPLIB** and **OLED-READY**.
A small clipped mark in the bottom-right corner is the visible part of an X.

The example fills a local frame, draws text at pixel coordinates, and calls
Show once. PA0 is SCL and PA1 is SDA. The SSD1306 uses I²C address 0x3C.
[CrispLib SSD1306 wiring, API, and sources in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-ssd1306.md)
