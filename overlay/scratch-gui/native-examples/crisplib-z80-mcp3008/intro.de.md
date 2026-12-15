# MCP3008 ADC

Starte die Simulation und öffne die serielle Konsole. Das Programm vergleicht Kanal- und Differenzmessungen an zwei Spannungsteilern. Ein erfolgreicher Lauf meldet `BUS OK` oder `BUS-OK` in CrispLogo.

Verwende 5 V für VDD und VREF. Das Latch steuert SCK, MOSI und CS über Q0, Q1 und Q3. Der Puffer an Port $41 liest MISO auf Bit 2.

[Pinbelegung, Quelltext und benannte API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-device-cards.md)
