# Text auf einem 20×4-LCD mit Pico 2

Wechsle in den **Simulationsmodus**. Das Programm initialisiert das LCD,
löscht die Anzeige und schreibt vier Texte an verschiedenen Positionen.
In der letzten Zeile steht `EDGE!` in den fünf rechten Spalten.

GP5 führt SCL und GP4 führt SDA. Der PCF8574 hat die Adresse `0x27`
auf der 5-V-Seite des bidirektionalen I²C-Pegelwandlers.
