Start the micro:bit V2 simulation. The near matrix shows one bright pixel. The far matrix shows three dimmer pixels.

A 74HCT245 shifts LOAD (P12), CLK (P13), and DIN (P15) to 5 V. Both matrices share LOAD, CLK, and power. Connect DOUT on the near panel to DIN on the far panel. Remove this wire and restart to see the near panel light on its own.

[Functions and source in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/max7219.md)
