# BH1750 Lichtsensor

Starte die Simulation und öffne die serielle Konsole. Die zwei Bytes ergeben 40.000 Lux. Ein erfolgreicher Lauf meldet `BUS OK` oder `BUS-OK` in CrispLogo.

Verwende VIA PB6 für SCL und PB7 für SDA (CrispLib-Pins 14 und 15). Beide Leitungen haben Pull-ups nach 3,3 V.

[Pinbelegung, Quelltext und benannte API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-device-cards.md)
