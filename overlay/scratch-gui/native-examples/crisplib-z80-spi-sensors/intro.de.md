## Was du siehst

Starte das gewählte CP/M-Programm im **Simulationsmodus** (▶). Der MAX7219 zeigt eine Raute und der SSD1306 zeichnet ein kleines Muster. Die serielle Konsole meldet `BUS OK`, nachdem das Programm die Spannungswerte des MCP3008, die Helligkeit des BH1750 und den Winkel und Magnetstatus des AS5600 geprüft hat.

## Wie es funktioniert

Der Z80 gibt SPI-Takt und -Daten über das Register an Port `$40` aus. Zwei Registerausgänge ziehen die I²C-Leitungen über Transistoren auf Masse. Der Puffer an Port `$41` liest die I²C-Leitungen und die SPI-Antwort. Zwei SRAM-Bausteine mit je 32 KiB decken den Adressraum ab. Der Debugger stellt dem geladenen `.COM`-Programm die CP/M-Konsolenfunktionen zur Verfügung.

[Schaltung, API und Quelltexte für alle fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-sensors.md)
