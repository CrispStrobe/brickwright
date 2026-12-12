## Display a message and use four other I²C devices

Switch to **Sim mode**. The first LCD row reads `CRISP` and the second
reads `OK` starting at column 2. The GPIO expander lights its LED,
the clock sets seconds to 12, the DAC generates about 3.75 V and the
writable EEPROM stores 195 at byte 255. The second EEPROM keeps its
original value because write protection is enabled.

The Controller serial console reports `I2C OK` after the program checks
all five devices. The micro:bit V2 drives the 3.3 V side of the
bidirectional shifter. The LCD and other peripherals use its 5 V side.

[Wiring, device APIs and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-peripherals.md)
