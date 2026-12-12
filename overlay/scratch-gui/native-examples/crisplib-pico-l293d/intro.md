# Drive an L293D motor with Pico

Switch to **Sim mode**. The motor turns forward, coasts briefly, reverses,
brakes, and ends coasting. The five language variants use the Pico's native
RP2040 firmware.

GP9 enables the bridge. GP4 and GP5 select direction. The 10 kΩ pull-down
disables the bridge while the controller resets.
[CrispLib Pico L293D wiring, API, and examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-l293d.md)
