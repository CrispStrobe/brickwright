# GPIO, Taster, LED-PWM und Motor auf dem Pico 2

Starte die Simulation. Die LED leuchtet kurz auf. Drücke den Taster und
lasse ihn los. Danach pulst die LED, und der Motor fährt vorwärts und
rückwärts. Der L293D bremst den Motor und lässt ihn dann auslaufen.
Die serielle Konsole meldet `GPIO OK`.

GP2 liest den Taster, GP13 steuert die LED über ihren Vorwiderstand.
GP9, GP4 und GP5 steuern den L293D. Mit dem Logikanalysator lässt sich
das Tastverhältnis von 25 % messen.

[Verdrahtung, APIs und Firmware-Quelltext](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-motor.md)
