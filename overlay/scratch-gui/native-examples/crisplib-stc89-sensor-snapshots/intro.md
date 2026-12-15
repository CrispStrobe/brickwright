# CrispLib I²C sensor snapshots on STC89

Start the simulation and open the serial console. The program reads
color, current, acceleration, light, and raw gas values. It checks a
representative value from each device and prints `SENSOR OK` when done.

Trace P1.6 (SCL) and P1.7 (SDA) to the level shifters. Four sensors
share the 3.3 V branch. The SGP30 has its own 1.8 V branch.

[Wiring, language examples, and device APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-workbenches.md)
