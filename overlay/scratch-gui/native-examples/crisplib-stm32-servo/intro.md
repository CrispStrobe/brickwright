# STM32F030 RC servo

Run the simulation and watch the servo move in both directions. The program sends twelve 1 ms pulses, followed by twelve 2 ms pulses, on PA3. Frames are 20 ms apart within each burst. The signal stays low after the program ends. The 5 V servo supply and the MCU share ground.

[CrispLib](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md)
