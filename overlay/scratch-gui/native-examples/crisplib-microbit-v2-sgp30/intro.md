# SGP30 gas sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the raw hydrogen and ethanol signals with a CRC check on each word.

micro:bit V2 uses P0 for SCL and P1 for SDA. A bidirectional level shifter connects the 3.3 V bus to the 1.8 V sensor.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-sensor-cards.md)
