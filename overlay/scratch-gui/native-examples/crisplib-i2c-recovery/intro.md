# I²C bus recovery

The two switches below the PCF8574 let you ground SCL and SDA independently.
The left switch is SCL and the right switch is SDA. The pull-up resistors
stay connected throughout the exercise.

1. With both switches open, start the simulator. The expander lights its
   LED and the serial console reports `I2C OK` or `BUS OK`.
2. Close the SCL switch, then restart the program. The console reports an
   error because the controller cannot raise the clock line.
3. Open the switch and restart. The PCF8574 responds and the LED lights.
4. Repeat with SDA held low. The controller cannot start a transfer while
   SDA is low. Release the switch and restart to recover.

Follow either wire or use the voltage overlay to see the held line at
ground while the other line remains pulled up.

[PCF8574 API and examples in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/pcf8574.md)
