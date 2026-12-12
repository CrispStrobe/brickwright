## Ein Display und vier weitere I²C-Geräte unter CP/M

Aktiviere den **Simulationsmodus**. In der ersten LCD-Zeile steht `CRISP`.
Die zweite Zeile zeigt `OK` ab Spalte 2. Der GPIO-Expander schaltet seine
LED ein, die Uhr setzt die Sekunden auf 12, der DAC liefert etwa 3,75 V
und der beschreibbare EEPROM speichert 195 an Byte-Adresse 255. Der
zweite EEPROM ist schreibgeschützt und behält seinen ursprünglichen Wert.

Nach der Prüfung aller fünf Geräte meldet die serielle Konsole im
Controller `I2C OK`. Jeder Eintrag startet das native CP/M-Programm in
der im Titel genannten Sprache. Der Z80 läuft mit 7,3728 MHz und nutzt
die Ports `$40` und `$41` für einen 5-V-Open-Drain-Bus.

[Schaltung, APIs und Bauanleitung](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-peripherals.md)
