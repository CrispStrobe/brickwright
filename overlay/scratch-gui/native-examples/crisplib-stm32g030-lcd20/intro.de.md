# Text auf einem 20×4-LCD mit STM32G030

Wechsle in den **Simulationsmodus**. Das Programm initialisiert das LCD,
löscht die Anzeige und schreibt vier Texte an verschiedenen Positionen.
In der letzten Zeile steht `EDGE!` in den fünf rechten Spalten.

PA0 führt SCL und PA1 führt SDA. Der PCF8574 hat die Adresse `0x27`
auf der 5-V-Seite des bidirektionalen I²C-Pegelwandlers.
