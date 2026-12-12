## Fünf I²C-Sensoren unter CP/M auslesen

Aktiviere den **Simulationsmodus** und öffne die serielle Konsole im
Controller. Das Programm liest Farbe (TCS34725), Spannung und Strom
(INA219), Bewegung (MPU6050), Licht (VEML7700) und Luftqualität (SGP30).
Nach der Prüfung aller Messwerte erscheint `SENSOR OK`. `SENSOR FAULT`
mit einer Zahl meldet einen Bibliotheksfehler. `SENSOR ERROR` zeigt einen
unerwarteten Messwert an.

Über Port `$40` zieht der Z80 die Signalleitungen mit NMOS-Transistoren
auf Masse. Port `$41` liest die Pegel. CrispLib verwendet auf dieser
Platine Pin 14 für SCL und Pin 15 für SDA. Pull-ups auf 3,3 V halten die
Leitungen im Ruhezustand auf High.

Die fünf Beispiele verwenden dieselbe Schaltung und führen je ein
CP/M-Programm in der im Titel genannten Sprache aus. Die
[CrispLib-Anleitung für Z80](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-sensor-snapshots.md)
verlinkt APIs, Quelltexte und Bauanleitung.
