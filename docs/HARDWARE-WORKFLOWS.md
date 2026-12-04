# Connect and program a physical board

Choose the exact device in **Code**, then decide whether you are testing it
in the simulator, downloading a file, or transferring a program to the
device. **Run** starts the selected run profile. Look for an explicit deploy,
flash, or connection action when working with hardware.

| Device or project | Transfer workflow |
| --- | --- |
| STC 8051 | [Build and flash Intel HEX](#build-and-flash-stc-firmware) |
| Raspberry Pi Pico running MicroPython | [Deploy a Python program over USB](#deploy-micropython-to-a-pico) |
| micro:bit, Calliope mini, or MakeCode Arcade | [Export the correct project or firmware](#export-a-makecode-project-or-firmware) |
| SPIKE Prime or MINDSTORMS | [Choose a USB, Bluetooth, or file workflow](#connect-a-lego-hub) |
| Tang Nano FPGA | [Prepare an HDL design and choose the programming route](#prepare-an-fpga-design) |

The [language and device matrix](generated/LANGUAGE-DEVICE-MATRIX.md) lists
the toolchains, simulators, and transport capabilities associated with each
target. The [hardware implementation notes](CHOOSING-HARDWARE.md) explain
where those capabilities come from.

## Build and flash STC firmware

Open a supported 8051/STC project and select the exact chip. Use
**Flash to board** when the editor offers it for your source and target.
For the CLI workflow, install SDCC and `stcgal`, then build from
pseudocode and select your board's serial port.

```sh
brickwright 8051 build program.bw --out program.ihx
brickwright 8051 flash program.ihx --port /dev/cu.usbserial-XXXX
```

Use the actual port name on your host and follow the board's ISP boot
procedure. When troubleshooting, verify compilation and the transfer
separately. A successful export gives you the exact file to retry with the
programmer. See the [terminal guide](CLI.md) for toolchain entry points.

## Deploy MicroPython to a Pico

1. Start a Pico with its MicroPython firmware installed and connect its USB
   serial interface.
2. Choose the Pico target in **Code** and select **Deploy to Pico** on a host
   with the required serial access. Select the Pico's port when prompted.
3. If the editor offers `main.py` as a download, transfer it with your
   MicroPython file tool. The saved program can run at the next boot.

Use **BOOTSEL** and `RPI-RP2` when installing a compatible UF2 firmware.
Return to normal boot for MicroPython serial deployment. The
[board implementation notes](CHOOSING-HARDWARE.md) and
[language and device matrix](generated/LANGUAGE-DEVICE-MATRIX.md) describe
which source profiles use MicroPython or a firmware exporter.

## Export a MakeCode project or firmware

Choose the exact MakeCode target when importing or exporting. Export a
project when you want to open and edit it in the target's MakeCode editor.
Export firmware for the board that will run it. The
[MakeCode toolchain table](MAKECODE.md#the-command-line-every-target-and-run-2026-10-13)
lists the supported target names and output formats. For Arcade, select the
device profile when producing firmware. Follow the [MakeCode workflows](MAKECODE-WORKFLOWS.md#export-for-an-editor-or-a-device)
to build and save it. For micro:bit and Calliope, check the
separate target settings even when a program uses the same block vocabulary.

## Connect a LEGO hub

- For SPIKE Prime running LEGO MINDSTORMS MicroPython firmware, identify the
  port with `brickwright spike probe` and follow the
  [SPIKE USB guide](../scripts/spike/README-usb-stream.md).
- For a Scratch extension that uses Bluetooth, choose its connection route
  and open **Settings → Connection diagnostics…** if the hub is missing.
  The [Bluetooth guide](BLUETOOTH.md) documents the app's Scratch Link
  transports and self-test.
- To exchange a project file with MINDSTORMS, use the
  [LMS archive guide](mindstorms-lms.md). To work with a virtual SPIKE hub,
  use the [independent SPIKE guide](independent-spike/README.md).

## Prepare an FPGA design

Use the [Tang Nano guide](TANG-NANO.md) to choose the exact board and pin
bindings, simulate the design, and check its available programming route.
With Yosys installed, you can render a diagram from the repository root.
Use `--top` to select the module or `--expand-depth` to control expansion.

```sh
npm run render:fpga -- design.v --output render
```
