# AT24C02 EEPROM

The STC89 writes 91 at byte offset 7. After the write cycle it uses a repeated START to read the byte back.

Start Sim mode and look for BUS OK in the serial console.
