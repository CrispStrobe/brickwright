# VEML7700 light sensor

Run the firmware and open the serial console at 9600 baud. A successful reading prints `SENSOR OK`, `SENSOR-OK` in CrispLogo, or `SENSOR 0` in ACK EM BASIC. Read the ambient and white light channels after the first integration period.

The controller uses P1.6 for SCL and P1.7 for SDA. A bidirectional translator connects the 5 V controller bus to the 3.3 V sensor.

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-sensor-snapshots.md)
