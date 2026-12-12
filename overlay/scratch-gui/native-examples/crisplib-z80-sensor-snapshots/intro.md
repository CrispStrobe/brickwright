## Read five I²C sensors from CP/M

Select **Sim mode** and open the Controller's serial console. The program
reads color (TCS34725), voltage and current (INA219), motion (MPU6050), light
(VEML7700), and air-quality signals (SGP30). It prints `SENSOR OK` after
checking every sample. `SENSOR FAULT` followed by a number is a library error.
`SENSOR ERROR` means a reading differed from the expected circuit input.

The Z80 writes port `$40` to pull the lines low through NMOS transistors and
reads the line levels at port `$41`. On this board CrispLib calls SCL pin 14
and SDA pin 15. The 3.3 V pull-ups hold the bus high when no device drives it.

The five entries share this circuit and each runs a CP/M program compiled from
the language in its title. The [CrispLib Z80 guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-sensor-snapshots.md)
links to the named APIs, source programs, and build recipe.
