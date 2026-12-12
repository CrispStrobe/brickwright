Choose **Arduino Uno** or **Arduino Nano**, then switch to **Sim**. The program reads color, shunt and bus voltage, motion, ambient light, and raw gas signals. Open **Controller** in the right pane to see `SENSOR OK` after the readings match the test circuit.

A5 is SCL and A4 is SDA. Two 4.7 kΩ resistors pull the bus up to 3.3 V. All five sensors use that rail, with a common ground to the 5 V controller.

The [CrispLib AVR sensor guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-sensor-snapshots.md) links to the five source programs and the named sensor APIs.
