# Draw text on an SH1106 OLED

Switch to **Sim mode**. The display shows **SH1106** at the left edge and
**OLED-READY** below it. The clipped X reaches the bottom-right corner.

PA0 is SCL and PA1 is SDA. The display uses I²C address 0x3C. Its 128 visible
columns start at RAM column 2. Draw into the frame and call Show once.
[CrispLib SH1106 wiring, API, and examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-sh1106.md)
