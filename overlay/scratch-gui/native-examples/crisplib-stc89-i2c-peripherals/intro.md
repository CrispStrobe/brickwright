# CrispLib 5 V I²C peripherals on STC89

Start the simulation. The expander lights the yellow LED, the LCD shows
`HI` and `OK`, and the DAC holds about 3.75 V. The program also sets the
clock seconds and attempts a write on each EEPROM. The protected
EEPROM keeps its previous value.

Follow P1.6 (SCL) and P1.7 (SDA) to the devices. The pull-up resistors
return both lines to 5 V when the controller and peripherals release them.

[Wiring, language examples, and device APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-workbenches.md)
