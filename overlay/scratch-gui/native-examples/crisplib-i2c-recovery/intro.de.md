# I²C-Bus wiederherstellen

Mit den beiden Schaltern unter dem PCF8574 kannst du SCL und SDA einzeln
mit Masse verbinden. Links liegt SCL, rechts SDA. Die Pull-up-Widerstände
bleiben während der gesamten Übung angeschlossen.

1. Starte die Simulation mit beiden Schaltern offen. Die LED am
   Port-Expander leuchtet und die Konsole meldet `I2C OK` oder `BUS OK`.
2. Schließe den SCL-Schalter und starte das Programm neu. Die Konsole
   meldet einen Fehler, weil der Controller die Taktleitung nicht auf
   High ziehen kann.
3. Öffne den Schalter und starte das Programm erneut. Der PCF8574
   antwortet und die LED leuchtet.
4. Wiederhole die Übung mit SDA. Solange SDA auf Low liegt, kann der
   Controller keine Übertragung beginnen. Öffne den Schalter und starte
   das Programm neu.

Verfolge die Leitungen oder blende die Spannungen ein. Nur die
festgehaltene Leitung liegt auf Masse.

[PCF8574-API und Beispiele in allen fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/pcf8574.md)
