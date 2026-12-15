# Z80/CP/M SH1106

Run the simulation to draw two lines on the 128×64 display. The firmware builds the image in RAM and sends all eight pages over I²C. The part uses a 3.3 V supply and address 0x3C. The visible page starts at column 2.

[CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/sh1106.md)
