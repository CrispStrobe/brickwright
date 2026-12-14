# MAX7219 LED-Matrix

Starte die Simulation und öffne die serielle Konsole. Die initialisierte LED-Matrix zeigt ein X. Ein erfolgreicher Lauf meldet `BUS OK` oder `BUS-OK` in CrispLogo.

STM32G030 verwendet PA2 (SCK), PA3 (MOSI), PA5 (LOAD). Der 74HCT245 übersetzt die 3,3-V-Signale für die 5-V-LED-Matrix.

[Pinbelegung, Quelltext und benannte API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-spi-device-cards.md)
