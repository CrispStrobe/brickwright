# VEML7700-Lichtsensor

Starte die Firmware und öffne die serielle Konsole. Eine erfolgreiche Messung meldet `SENSOR OK`, `SENSOR-OK` in CrispLogo oder `SENSOR 0` in ACK EM BASIC. Lies nach der ersten Integrationszeit die Umgebungslicht- und Weißkanäle.

Pico 2 verwendet GP5 für SCL und GP4 für SDA. Beide Leitungen haben Pull-up-Widerstände nach 3,3 V.

[Anschlüsse, Quellcode und API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-sensor-cards.md)
