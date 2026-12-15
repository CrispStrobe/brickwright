# Shift registers, seven-segment digit and TMP36

The 65C02 uses the W65C22 to shift an eight-bit pattern into a seven-segment digit. It reads a second shift register, displays A, clears the digit, and reads the TMP36 through an MCP3008. In Sim mode, watch the digit and then read BUS OK in the serial console.
