# BH1750 Lichtsensor

Starte die Simulation und öffne die serielle Konsole. Die zwei Bytes ergeben 40.000 Lux. Ein erfolgreicher Lauf meldet `BUS OK` oder `BUS-OK` in CrispLogo.

STM32F030 verwendet PA0 für SCL und PA1 für SDA. Beide Leitungen haben Pull-ups nach 3,3 V.

[Pinbelegung, Quelltext und benannte API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-sensor-cards.md)
