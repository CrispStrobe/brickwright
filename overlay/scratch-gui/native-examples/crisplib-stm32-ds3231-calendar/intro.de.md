# Den DS3231-Kalender einstellen

Das Programm weist den 29. Februar 2023 zurück, stellt den 29. Februar 2024
um 23:58:59 Uhr ein und liest den gesamten Kalender zurück. Der Wochentag
ist Donnerstag (5 bei einer Zählung ab Sonntag). Starte die Simulation
und prüfe die Erfolgsmeldung in der seriellen Konsole.

Der DS3231 hat die I²C-Adresse 0x68. SCL liegt bei beiden STM32-Profilen
auf PA0 und SDA auf PA1. Die anderen I²C-Bausteine haben eigene Adressen.

Die [DS3231-API und die Beispielprogramme](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/ds3231.md#set-the-calendar-on-stm32)
enthalten die Bauanleitung für alle fünf Sprachen.
