# Text auf einem SH1106-OLED zeichnen

Wechsle in den **Simulationsmodus**. Das Display zeigt **SH1106** am linken
Rand und darunter **OLED-READY**. Unten rechts ist der sichtbare Teil eines X.

PA0 ist SCL, PA1 ist SDA. Das Display verwendet die I²C-Adresse 0x3C. Die
128 sichtbaren Spalten beginnen bei RAM-Spalte 2. Show überträgt das fertige Bild.
[CrispLib SH1106 API und Beispiele](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-sh1106.md)
