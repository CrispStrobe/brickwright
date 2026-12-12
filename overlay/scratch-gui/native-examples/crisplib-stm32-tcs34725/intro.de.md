# Helligkeit mit TCS34725 und STM32F030 messen

Wechsle in den **Simulationsmodus** und öffne den **Controller**.
Das Programm startet den Farbsensor, liest den Clear-Kanal und
meldet bei den erwarteten 50.000 Zählern `SENSOR OK`.

PA0 führt SCL und PA1 führt SDA. Der TCS34725 hat die Adresse `0x29`
am 3,3-V-I²C-Bus.
