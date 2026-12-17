Starte die Simulation mit micro:bit V2. Die erste Matrix zeigt einen hellen Punkt, die zweite drei dunklere Punkte.

Der 74HCT245 setzt LOAD (P12), Takt (P13) und Daten (P15) auf 5 V um. Beide Matrizen teilen sich LOAD, Takt und Versorgung. DOUT der ersten Matrix führt zu DIN der zweiten. Entferne diese Leitung und starte neu, um nur die erste Matrix leuchten zu sehen.

[Funktionen und Quellcode in allen fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/max7219.md)
