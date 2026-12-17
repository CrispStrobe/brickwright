Starte die Simulation mit Pico 2. Die erste Matrix zeigt einen hellen Punkt, die zweite drei dunklere Punkte.

Der 74HCT245 setzt die Signale Takt (GP18), Daten (GP19) und LOAD (GP17) auf 5 V um. Beide Matrizen teilen sich Takt und LOAD. DOUT der ersten Matrix führt zu DIN der zweiten. Entferne diese Leitung und starte neu, um nur die erste Matrix leuchten zu sehen.

[Funktionen und Quellcode in allen fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-api/max7219.md)
