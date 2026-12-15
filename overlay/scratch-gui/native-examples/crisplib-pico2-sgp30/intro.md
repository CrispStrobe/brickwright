# SGP30 gas sensor

Run the firmware and open the serial console. A successful reading prints `SENSOR OK`, `SENSOR-OK` in CrispLogo, or `SENSOR 0` in ACK EM BASIC. Read the raw hydrogen and ethanol signals with a CRC check on each word.

Pico 2 uses GP5 for SCL and GP4 for SDA. A bidirectional level shifter connects the 3.3 V bus to the 1.8 V sensor.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-sensor-cards.md)
