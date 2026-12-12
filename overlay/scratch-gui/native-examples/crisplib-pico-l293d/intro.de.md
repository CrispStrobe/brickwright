# Einen L293D-Motor mit Pico steuern

Wechsle in den **Simulationsmodus**. Der Motor dreht vorwärts, läuft aus,
dreht rückwärts, bremst und läuft am Ende wieder frei. Die fünf
Sprachvarianten verwenden native RP2040-Firmware.

GP9 aktiviert die Brücke. GP4 und GP5 bestimmen die Richtung. Der
10-kΩ-Pull-down schaltet die Brücke während des Resets ab.
[CrispLib Pico L293D API und Beispiele](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-l293d.md)
