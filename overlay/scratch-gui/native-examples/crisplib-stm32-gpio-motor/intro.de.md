# Taster, LED, Motor und Servo am STM32F030

Wechsle in den **Simulationsmodus**. Halte den Taster kurz gedrückt und lasse ihn dann los. Das Programm übernimmt den neuen Zustand erst nach drei übereinstimmenden Messungen.

Die LED leuchtet mit 25 % Tastgrad, erlischt und leuchtet dann mit 100 %. Der Gleichstrommotor läuft vorwärts, rollt aus, läuft rückwärts, bremst und rollt erneut aus. Anschließend bewegt sich das Servo nacheinander in Richtung beider Endlagen. Zum Abschluss meldet die Konsole **GPIO OK**.

[Verdrahtung, API und Quellcode für fünf Sprachen](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32f030-gpio-motor.md)
