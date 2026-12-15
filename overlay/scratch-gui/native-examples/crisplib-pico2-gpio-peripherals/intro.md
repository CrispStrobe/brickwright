# Shift registers, keypad, display, and TMP36 on Pico 2

Run the firmware and open the serial console. The output register latches
`0xA5`, the display briefly shows `A`, and the input register reads `0xA5`.
The program scans the held key at R2/C1 and reads the TMP36 through an
MCP3008 with a 3.3 V reference. The serial console ends with `BUS OK`.

[Pin map, five program sources, and the simulator replay](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-peripherals.md)
