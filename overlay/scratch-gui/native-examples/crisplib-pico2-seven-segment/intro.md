# Seven-segment digit

The common-cathode digit shows hexadecimal A for 100 ms then clears and restores A so it remains visible. Open the serial console to see the result.

Use GP6 for data, GP7 for the shift clock, and GP8 for the latch. The 74HC595 drives the digit through eight resistors.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-device-cards.md)
