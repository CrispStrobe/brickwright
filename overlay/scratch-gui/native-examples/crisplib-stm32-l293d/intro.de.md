# L293D-Motor mit STM32F030 steuern

Wechsle in den **Simulationsmodus**. Der Motor dreht vorwärts, läuft
kurz frei, dreht rückwärts und bremst. Am Ende ist die Brücke wieder
abgeschaltet.

PA6 schaltet die Brücke ein. PA4 und PA5 legen die Richtung fest.
Der 10-kΩ-Pull-down hält die Brücke beim Reset abgeschaltet.
