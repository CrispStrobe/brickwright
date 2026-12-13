# Shift registers, seven-segment digit and TMP36 · STM32G030

Run the firmware and open the serial console. The LEDs show the byte 0xA5, then the seven-segment pattern for A. The 74HC165 reads 0xA5 from its wired inputs. The program measures the TMP36 through the MCP3008 and prints `BUS OK`.

[Pin map, five program sources, and the simulator replay](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-gpio-peripherals.md)
