# SGP30 gas sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK` or `SENSOR-OK` in CrispLogo. Read the raw hydrogen and ethanol signals with a CRC check on each word.

On the Z80 latch board, use CrispLib pin 14 for SCL and 15 for SDA. Both bus lines have 3.3 V pull-ups. A bidirectional shifter connects the bus to the sensor’s 1.8 V domain.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-sensor-cards.md)
