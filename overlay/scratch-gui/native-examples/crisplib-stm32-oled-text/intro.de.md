# Text auf einem SSD1306-OLED zeichnen

Wechsle in den **Simulationsmodus**. Das Display zeigt **CRISPLIB** und
**OLED-READY**. Unten rechts ist der sichtbare Teil eines X zu sehen.

Das Beispiel füllt einen Bildpuffer, zeichnet Text an Pixelkoordinaten und
überträgt das fertige Bild mit Show. PA0 ist SCL, PA1 ist SDA. Die I²C-Adresse
des SSD1306 ist 0x3C.
[CrispLib SSD1306 API und Beispiele in allen fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-ssd1306.md)
