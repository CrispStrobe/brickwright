# CrispLib 5-V-I²C-Peripherie am STC89

Starte die Simulation. Der Port-Expander schaltet die gelbe LED ein,
das LCD zeigt `HI` und `OK`, und der DAC liefert etwa 3,75 V. Das
Programm setzt die Sekunden der Uhr und versucht, beide EEPROMs zu
beschreiben. Das geschützte EEPROM behält seinen bisherigen Wert.

Verfolge P1.6 (SCL) und P1.7 (SDA) zu den Geräten. Die Pull-up-Widerstände
ziehen beide Leitungen auf 5 V, wenn alle Teilnehmer sie freigeben.

[Schaltplan, Quellcode und Geräte-APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-workbenches.md)
