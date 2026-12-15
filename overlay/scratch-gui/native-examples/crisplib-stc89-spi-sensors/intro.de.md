# CrispLib SPI- und I²C-Peripherie am STC89

Starte die Simulation. Der MAX7219 schaltet die vier Eck-LEDs ein und
das SSD1306 zeichnet eine kurze Spalte am rechten Rand. Das Programm
prüft auch einen ADC-Eingang, die Lichtstärke und den magnetischen Winkel.

Die SPI-Geräte teilen sich Takt und Datenausgang. Die Matrix wird über
P1.5 ausgewählt, der ADC über P1.0. P1.6 und P1.7 führen über einen
Pegelwandler zum separaten I²C-Zweig.

[Schaltplan, Quellcode und Geräte-APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-workbenches.md)
