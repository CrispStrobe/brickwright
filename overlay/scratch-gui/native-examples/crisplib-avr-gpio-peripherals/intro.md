# Shift registers, keypad, display, and TMP36

Run the firmware and open the serial console. Eight outputs latch `0xA5`
and then the display shows `A`. The program reads `0xA5` from the input shift
register and scans the held key at R2/C1. The ADC reads the TMP36 at 25 °C.
The last line is `BUS OK` when the firmware completes the checks.

The Uno R3 and classic Nano use the same HEX image and logical pin numbers.
[Pin map, five program sources, and the simulator replay](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-gpio-peripherals.md)
