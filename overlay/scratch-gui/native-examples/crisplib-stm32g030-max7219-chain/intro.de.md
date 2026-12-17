Starte die Simulation mit STM32G030. Die erste Matrix zeigt einen hellen Punkt, die zweite drei dunklere Punkte.

Der 74HCT245 setzt LOAD (PA5), Takt (PA2) und Daten (PA3) auf 5 V um. Beide Matrizen teilen sich LOAD, Takt und Versorgung. DOUT der ersten Matrix führt zu DIN der zweiten. Entferne diese Leitung und starte neu, um nur die erste Matrix leuchten zu sehen.

[Funktionen und Quellcode in allen fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/max7219.md)
