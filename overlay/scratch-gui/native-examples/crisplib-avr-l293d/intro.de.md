Wähle Arduino Uno R3 oder den klassischen Nano. Beide führen dieselbe
ATmega328P-Firmware mit 16 MHz aus. D9 aktiviert den L293D. D4 und D5
steuern die Drehrichtung. Ein Pull-down hält die Freigabe auf Low,
solange die Anschlüsse als Eingänge geschaltet sind.

Wechsle in den **Simulationsmodus**. Der Motor läuft vorwärts, rollt
aus, läuft rückwärts, bremst und rollt erneut aus. Das Programm
meldet sein Ergebnis auf der seriellen Konsole.
