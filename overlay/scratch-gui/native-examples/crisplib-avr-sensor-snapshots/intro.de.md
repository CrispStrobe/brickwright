Wähle **Arduino Uno** oder **Arduino Nano** und dann **Sim**. Das Programm liest Farbe, Shunt- und Busspannung, Bewegung, Umgebungslicht und Gasrohsignale. Unter **Controller** im rechten Bereich zeigt die serielle Konsole `SENSOR OK`, wenn die Messwerte zum Testaufbau passen.

A5 ist SCL und A4 ist SDA. Zwei 4,7-kΩ-Widerstände ziehen den Bus auf 3,3 V. Alle fünf Sensoren werden aus dieser Schiene versorgt. Ihre Masse ist mit der des 5-V-Controllers verbunden.

Die [CrispLib-Anleitung zu AVR-Sensoren](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-sensor-snapshots.md) enthält die fünf Programme und die Sensor-APIs.
