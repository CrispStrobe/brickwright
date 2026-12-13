# Schieberegister, Tastenfeld, Anzeige und TMP36

Starte die Firmware und öffne das serielle Terminal. Die acht Ausgänge
übernehmen `0xA5`. Anschließend zeigt die Siebensegmentanzeige `A`.
Das Programm liest `0xA5` aus dem Eingaberegister, prüft die Taste an
R2/C1 und misst 25 °C am TMP36. Bei Erfolg erscheint `BUS OK`.

Uno R3 und klassischer Nano verwenden dieselbe HEX-Datei und dieselben
logischen Pinnummern.
[Pinbelegung, Programme und Simulatortest](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-gpio-peripherals.md)
