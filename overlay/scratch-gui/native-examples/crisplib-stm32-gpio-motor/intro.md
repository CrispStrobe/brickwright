# Button, LED, motor, and servo on STM32F030

Switch to **Sim mode**. Press and hold the button briefly, then release it. The program waits for three consecutive samples before accepting each transition.

The LED runs at 25% duty, goes dark, then lights at 100%. The DC motor runs forward, coasts, reverses, brakes, and coasts again. The servo then moves toward each endpoint in turn. The console reports **GPIO OK** when the program finishes.

[Wiring, API, and source in five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32f030-gpio-motor.md)
