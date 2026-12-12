Switch to **Sim**. The micro:bit V2 reads color, shunt and bus voltage, motion, ambient light, and raw gas signals. Open **Controller** in the right pane to see `SENSOR OK` when the readings match the test circuit.

P0 is SCL and P1 is SDA. Two 4.7 kΩ resistors pull the lines up to 3.3 V. All five sensors share the breakout's ground. [CrispLib wiring, device APIs, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-sensor-snapshots.md)
