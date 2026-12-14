# GPIO, button, LED PWM and motor on Pico 2

Start the simulation. The LED briefly lights before the firmware waits
for the button. Press and release it to run the LED PWM sequence and
drive the motor forward and backward. The L293D then brakes and coasts.
The serial console ends with `GPIO OK`.

GP2 reads the button, GP13 drives the LED through its resistor, and GP9,
GP4 and GP5 drive enable and the L293D inputs. Explore the waveform with
the logic analyzer to see the 25% duty cycle.

[Wiring, named APIs and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-motor.md)
