# CrispLib SPI und I²C auf dem 65C02

## Das siehst du

Starte das ROM, um ein Kreuz auf der MAX7219-LED-Matrix und Pixel
auf dem SSD1306-OLED anzuzeigen. Die Firmware prüft auch den
Analog-Digital-Wandler, den Licht- und den magnetischen Winkelsensor.

## Probiere es aus

- Untersuche PB0 bis PB4 am VIA. Verfolge Takt und Daten zum
  Analog-Digital-Wandler und zum 5-V-Pegelwandler der LED-Matrix.
- Suche die beiden I²C-Pull-up-Widerstände an PB6 und PB7.
- Öffne das Beispiel einer anderen Sprache und führe ein anderes
  ROM auf derselben Schaltung aus.

## Was passiert

Die SPI-Bausteine teilen sich Takt und Datenausgang. Jeder Baustein
hat eine eigene aktive Low-Auswahlleitung. Die I²C-Bausteine teilen
sich zwei Open-Drain-Leitungen. Die Adressdekodierung spiegelt die
VIA-Register von $6000 bis $7FFF. Damit erreichen Eater- und
G-Pascal-ROMs denselben VIA. Die Eater-Beispiele schreiben ihre
Ausgabe über die ACIA. Die Kommandozeilenprüfung dekodiert die
Ausgabe der ACK-Beispiele auf VIA PA1.

[Verdrahtung, bearbeitbare Programme und ROM-Builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-sensors.md)
