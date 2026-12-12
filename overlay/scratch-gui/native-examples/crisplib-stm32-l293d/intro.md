# Drive an L293D motor with STM32F030

Switch to **Sim mode**. The motor turns forward, coasts briefly, turns
in reverse, and brakes. The program leaves the bridge coasting at the
end.

The example binds the pins once, then selects the motor action. PA6 is
enable. PA4 and PA5 are the direction inputs. The 10 kΩ pull-down keeps
enable low while the controller resets.
[CrispLib L293D API and sources in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-l293d.md)
