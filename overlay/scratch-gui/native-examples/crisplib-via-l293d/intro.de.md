Der 65C02 führt das Programm aus dem ROM aus. Der W65C22 steuert den
L293D über PB2 (Freigabe), PB1 (Eingang 1) und PB0 (Eingang 2).
Timer 1 bestimmt die Dauer der Motorphasen.

Wechsle in den **Simulationsmodus** und beobachte den Motor. Er läuft
vorwärts, rollt aus, läuft rückwärts, bremst und rollt erneut aus.
Beim Richtungswechsel wird die Brücke kurz deaktiviert. Bei einem
Timerfehler schaltet das Programm die Brücke aus.
