# MAX7219 LED-Matrix

Starte die Simulation und öffne die serielle Konsole. Die initialisierte LED-Matrix zeigt ein X. Ein erfolgreicher Lauf meldet `BUS OK`, `BUS-OK` in CrispLogo oder `BUS 0` in ACK EM BASIC.

Pico 2 verwendet GP18 (SCK), GP19 (MOSI), GP17 (LOAD). Der 74HCT245 übersetzt die 3,3-V-Signale für die 5-V-LED-Matrix.

[Pinbelegung, Quelltext und benannte API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-spi-device-cards.md)
