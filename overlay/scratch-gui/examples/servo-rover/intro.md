---
level: beginner
teaches: [servo, pwm-control, differential-drive]
---
## Build a two-wheel rover

Mount two orange three-wire 360° servos on opposite sides of a brick chassis. Fit a wheel to each shaft and add a free-turning caster or a smooth skid under the other end. Mount the controller and a separate regulated 5 V servo supply above the chassis. Connect all grounds together. Verify the servo pinout before connecting its supply.

| Controller | Left signal | Right signal |
| --- | --- | --- |
| Raspberry Pi Pico | GP16 | GP17 |
| Arduino Uno or classic Nano | D9 | D10 |
| Arduino Mega 2560 | D11 | D12 |
| ESP32 or ESP32-S3 | GPIO18 | GPIO21 |
| ESP8266 | GPIO4 | GPIO5 |
| STM32F030 | PA6 | PA7 |
| STC89C52RC | P1.0 | P1.1 |
| STC12C5A60S2 | P1.0 | P1.1 |

## Run the program

Choose an MCU in **Circuit → Examples** to load its wiring with the same program. Press the green flag. The rover drives both wheels forward, pauses, pivots, and repeats four times. In Circuit, watch each shaft rotate. Switch to Code to edit the speeds and timings, then convert back to Blocks. You can also use `spin servo "left-wheel" at 25% for 0.5 seconds` to test one wheel.

For a new circuit, add **Motors → 360° Continuous Servo** in the Parts palette. Double-click the part to tune its neutral and pulse limits. Use the part's ID in the spin block.

The wheels face opposite ways. The drive block reverses the right servo command so that positive speeds on both sides drive forward. A zero speed sends the calibrated neutral in hardware examples. Timed turns depend on the surface, wheel diameter and battery, so adjust the pivot duration for your chassis.

On an unloaded bench, find the stop pulse for each servo before attaching the wheels. Start at 1500 µs and adjust in small steps until each shaft stays still. The model uses a 50 Hz signal and a default range of 1000–2000 µs.

For the ESP32 Wi-Fi bridge, add `connect technic servo360 via esp32` before the loop and join the rover's access point. The same rover blocks then send motion commands to the ESP32. Use the bridge's Safari controls for manual driving.

[C, ACK BASIC, ACK Pascal, CrispBASIC, and MicroPython programs](https://github.com/CrispStrobe/CrispLib/tree/991b9d5413fa893deb0074c216808261e919e9aa/examples/circuit/servo-rover) run the same course using the pins in the table. The STC89C52RC examples use a 22.1184 MHz crystal in 12T mode. The STC12C5A60S2 examples use an 11.0592 MHz crystal and divide the Timer 0 clock by 12. The hardware instructions include a one-servo calibration program for the Pico.
