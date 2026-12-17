Start the Pico 2 simulation to draw one pixel on the near matrix and three on the far matrix. The near matrix is brighter.

The Pico 2 sends clock (GP18), data (GP19), and LOAD (GP17) through a 74HCT245. Both panels share the 5 V clock and LOAD signals. The near panel's DOUT feeds the far panel's DIN. Remove this wire and restart to see the near panel light on its own.

[Functions and source in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/max7219.md)
