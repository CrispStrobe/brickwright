# Z80/CP/M SH1106

Starte die Simulation, um zwei Zeilen auf die 128×64-Anzeige zu zeichnen. Die Firmware baut das Bild im RAM auf und überträgt alle acht Seiten über I²C. Das Display verwendet 3,3 V und die Adresse 0x3C. Die sichtbare Seite beginnt in Spalte 2.

[CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/sh1106.md)
