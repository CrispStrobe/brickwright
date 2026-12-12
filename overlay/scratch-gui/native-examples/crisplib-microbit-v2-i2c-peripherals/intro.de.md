## Ein Display und vier weitere I²C-Geräte verwenden

Aktiviere den **Simulationsmodus**. In der ersten LCD-Zeile steht `CRISP`.
Die zweite Zeile zeigt `OK` ab Spalte 2. Der GPIO-Expander schaltet seine
LED ein, die Uhr setzt die Sekunden auf 12, der DAC liefert etwa 3,75 V
und der beschreibbare EEPROM speichert 195 an Byte-Adresse 255. Der
zweite EEPROM ist schreibgeschützt und behält seinen ursprünglichen Wert.

Nach der Prüfung aller fünf Geräte meldet die serielle Konsole im
Controller `I2C OK`. Der micro:bit V2 treibt die 3,3-V-Seite des
bidirektionalen Pegelwandlers. Das LCD und die anderen Geräte liegen
auf seiner 5-V-Seite.

[Schaltung, APIs und Bauanleitung](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-peripherals.md)
