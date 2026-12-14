# Schieberegister, Tastenfeld, Anzeige und TMP36 am Pico

Starte die Firmware und öffne das serielle Terminal. Das Ausgaberegister
übernimmt `0xA5`, die Anzeige zeigt kurz `A`, und das Eingaberegister
liefert `0xA5`. Das Programm prüft die Taste an R2/C1 und liest den TMP36
über einen MCP3008 mit 3,3 V Referenzspannung. Bei Erfolg erscheint `BUS OK`.

[Pinbelegung, Programme und Simulatortest](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-peripherals.md)
