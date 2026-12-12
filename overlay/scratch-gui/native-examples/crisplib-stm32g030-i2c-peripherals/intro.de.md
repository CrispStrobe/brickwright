# STM32G030 mit Zeichen-LCD und I²C-Peripherie

Wechsle in den **Simulationsmodus**. In der ersten Zeile des LCD steht
`CRISP`. In der zweiten erscheint `OK` ab der dritten Spalte. Die LED
am GPIO-Expander leuchtet. Das Programm stellt die Sekunden der Uhr ein,
setzt den DAC auf drei Viertel des Bereichs und prüft je ein EEPROM mit
und ohne Schreibschutz.

PA0 führt SCL und PA1 führt SDA. Ein bidirektionaler Pegelwandler verbindet
den 3,3-V-Controller mit der 5-V-Peripherie.
