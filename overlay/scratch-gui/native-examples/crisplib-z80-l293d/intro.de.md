Der Z80 führt ab Adresse $0100 ein CP/M-Programm aus. Ein Schreibzugriff
auf Port $40 aktualisiert das 74HC374-Register. Q2 aktiviert den
L293D-Kanal, Q1 und Q0 steuern die Drehrichtung.

Wechsle in den **Simulationsmodus** und beobachte den Motor. Er läuft
vorwärts, rollt aus, läuft rückwärts, bremst und rollt erneut aus. Die
Firmware deaktiviert die Brücke vor jeder Änderung der Richtungssignale.
Das Programm meldet sein Ergebnis auf der CP/M-Konsole.
