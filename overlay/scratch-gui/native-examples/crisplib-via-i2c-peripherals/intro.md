# CrispLib I²C peripherals on the 65C02

Run the ROM. The expander lights the yellow LED, the LCD shows `CRISP`
and `OK` on separate rows, and the DAC holds 3.75 V. The program also
checks the clock's minutes and the two EEPROMs. Only the writable EEPROM
should retain the byte the program sends.

Follow PB6 (SCL) and PB7 (SDA) from the W65C22 to the devices. The
two pull-up resistors return the lines to 5 V between transfers.

[Wiring, device APIs, and source in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-workbenches.md)
