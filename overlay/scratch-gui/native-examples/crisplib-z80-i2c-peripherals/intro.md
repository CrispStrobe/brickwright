## Display a message and use four other I²C devices from CP/M

Switch to **Sim mode**. The first LCD row reads `CRISP` and the second
reads `OK` starting at column 2. The GPIO expander lights its LED,
the clock sets seconds to 12, the DAC generates about 3.75 V and the
writable EEPROM stores 195 at byte 255. The second EEPROM has write
protection enabled and keeps its original value.

The Controller serial console reports `I2C OK` after the program checks
all five devices. Each entry runs the native CP/M program for the
language in its title. The 7.3728 MHz Z80 uses ports `$40` and `$41` for
a 5 V open-drain bus.

[Wiring, device APIs and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-peripherals.md)
