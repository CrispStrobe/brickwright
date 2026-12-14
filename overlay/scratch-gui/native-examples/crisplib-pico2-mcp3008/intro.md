# MCP3008 ADC

Start the simulation and open the serial console. The program compares channel and differential readings from a pair of resistor dividers. A successful run prints `BUS OK`, `BUS-OK` in CrispLogo, or `BUS 0` in ACK EM BASIC.

Pico 2 uses GP18 (SCK), GP19 (MOSI), GP20 (CS), GP16 (MISO).

[Pin map, source and named API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-spi-device-cards.md)
