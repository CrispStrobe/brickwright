# Z80/CP/M HD44780 20×4

Starte die Simulation, um alle vier Zeilen des 20×4-LCD zu beschreiben. Das PCF8574-Modul nutzt die I²C-Adresse 0x27. Das Ausgabelatch bei 0x40 steuert SCL und SDA über Open-Drain. Der Eingangspuffer bei 0x41 liest beide Leitungen.

[CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/hd44780.md)
