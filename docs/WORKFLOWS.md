# Brickwright application workflows

A Brickwright project brings together a program, its target, and the parts of
the workspace that observe or control it. Set the target and profile before
running source. Use the [terminal guide](CLI.md) for the corresponding
headless workflows.

## Build and measure a circuit

1. Open **Circuit**. Choose an example from the gallery, or place a power source,
   a breadboard, and components from **Parts**.
2. Connect the components. Look at the circuit analysis and design-rule checks
   before applying power. Checks can identify issues such as a floating input
   or a short across the supply.
3. Start the simulation. Change an input, such as a switch, and observe a node
   with the meter or scope. The schematic view helps trace connections on a
   dense breadboard.
4. Save the project before making a second measurement. Keep the same
   stimulus and measurement points when comparing two designs.

The solver models the supported electrical components. Its readings depend on
component fidelity and the chosen simulation conditions. For repeatable terminal
measurements, use the circuit test command in the [CLI guide](CLI.md) or the
[bwc instrument guide](https://github.com/CrispStrobe/bw-circuit-ui/blob/master/docs/CLI-INSTRUMENTS.md).
The [circuit/CAD guide](CIRCUIT-CAD-CO-SIMULATION.md) covers electrical and
mechanical coupling.

## Exchange a design or edit a costume

Save the Brickwright workspace as an `.sb3`. Use the Circuit import and export
controls to exchange supported designs with KiCad, EasyEDA, EAGLE, or LTspice.
Check the converted components and their connections before running the circuit.

Open **Costumes** or **Backdrops** to edit the project's artwork. In vector
mode, use the objects and properties panels to select, order, and align shapes.
In bitmap mode, use layers and the selection tools to edit pixels.

## Write and run programs

**Blocks** runs Scratch scripts. **Code** offers editable text and native
compiler or interpreter profiles. The machine selector sets the target
environment. The profile selects a language toolchain and the way Brickwright
runs or exports its output.

1. Choose a machine or **Scratch Stage** in **Code**.
2. Choose a compatible run profile. Use **Examples** to find source for that
   combination.
3. Open an example, inspect the source, then select **Run**. For a console
   profile, look in **Controller** for output. For firmware, observe the
   corresponding Controller, circuit, or debugger view.
4. Save the project. Use **Download** when you need the compiler artifact
   for another emulator, host, or device.

For a first console run, choose **Scratch Stage**, open **Print 42 in EM22**,
and select **Run**. The emulator output appears in Controller. The green flag
starts Scratch scripts and a connected circuit. A selected standalone code
profile can also define what the green flag starts.

Use a conversion command when you want text and blocks to share a program
representation. Supported language subsets are mapped in both directions.
Inspect the conversion diagnostics before adopting generated source or blocks.
An independent compiler profile accepts its own language and target contract.

| Source family | Workflow reference |
| --- | --- |
| Blocks, pseudocode, Python, JavaScript, and supported conversion subsets | [Code language and device bridge](CODE-TAB-LANGUAGE-DEVICE-BRIDGE.md) |
| ACK C, Pascal, Modula-2, BASIC, Fortran, Occam, or Algol 68S | [ACK execution profiles](ACK-EXECUTION-QUALIFICATION.md) |
| BBC BASIC source with CrispBASIC | [Supported profiles and terminal builds](ACK-EXECUTION-QUALIFICATION.md), [CrispBASIC documentation](https://github.com/CrispStrobe/crispbasic/tree/main/docs) |
| Cowgol source and intermediate EM modules | [Terminal compiler guide](CLI.md), [Cowgol documentation](https://github.com/CrispStrobe/cowgol/tree/main/doc) |
| MakeCode or MicroPython firmware and projects | [MakeCode import and export](MAKECODE.md) |

## Boot or debug a machine

Use the machine's supported loader when you already have program or disk bytes.
A DOS or CP/M `.COM` needs the correct machine even though both systems use the
same extension. A bootable PC/XT floppy uses a disk image. Firmware loaders
accept the format listed for the chosen board.

- **Run a local artifact in Code.** Use the Run menu for a supported linked EM
  image or DOS, CP/M, or PC/XT artifact. The existing editor source stays
  available for the next build.
- **Boot a system from media.** Open Machine Manager and choose or supply the
  configured media. The [x86 loading guide](I80386-GUI.md) covers DOS guests
  and media. The [loading scope](X86-LOADING-SCOPE.md) distinguishes formats
  and execution backends.
- **Inspect the running system.** Open **Debugger** for execution state,
  registers, or stepping on a supported target. Use **Controller** for the
  target's display, input controls, or serial output.
- **Re-run a test from the terminal.** Use [`machine run-program`](CLI.md)
  for raw DOS and CP/M programs. You can queue input, pass arguments, supply
  guest files, and capture a guest output file.

The [emulator target matrix](TARGET-EMULATOR-PERFORMANCE.md) identifies the
supported models, peripherals, and evidence for each target.

## Build and control a robot

Open **Robots**, select a Robot Lab example, and run it once before changing
its parts, connections, or program. To study motion, change one motor command
or one mechanical setting at a time and compare the result.

For an editable CAD model with a circuit, enable **Settings → Workspace →
CAD Editor** and open the CAD **Program** controls. Start with Scout to trace
motor current from the circuit through a joint and encoder feedback back to
the program. The [robot builder guide](ROBOT-LAB-MODEL-BUILDER.md) explains
editing and the [co-simulation guide](CIRCUIT-CAD-CO-SIMULATION.md) describes
model coverage and limits.

## Run on real hardware

Choose the exact device and connection route before compiling or flashing.
A simulated controller and a physical controller use separate connections.

- **STC 8051.** Build an Intel HEX file for the selected STC board, identify
  its serial port, and follow the board's ISP boot procedure. The [CLI
  guide](CLI.md) covers SDCC and `stcgal`.
- **LEGO SPIKE and MINDSTORMS.** Pick the target and transport supported by
  that model. For SPIKE USB, follow the [USB bridge guide](../scripts/spike/README-usb-stream.md).
  The [MINDSTORMS archive guide](mindstorms-lms.md) covers `.lms` exchange.
  The [independent SPIKE guide](independent-spike/README.md) covers its virtual
  hardware.
- **Digital logic.** Use the [Tang Nano guide](TANG-NANO.md) for synthesis,
  pin bindings, simulation, and the hardware flashing status. With Yosys
  installed, render HDL to an SVG using `npm run render:fpga -- design.v
  --output render`. The renderer supports `--top` and `--expand-depth`.

## Work through a lesson

Open **Lessons** to find a guided exercise, then open its workspace. Use the
lesson to predict a result, run the experiment, and compare what you observed.

- [Logikus Lab](LOGIKUS-LAB.md) uses ideal switches and lamps to test a wired
  logic design across its inputs.
- [CARDIAC Lab](CARDIAC-LAB.md) lets you step a small decimal computer and
  follow each memory and register change.
- The [MakeCode guide](MAKECODE.md) explains how to open a project or firmware
  cartridge and which parts of it can run or be edited in Brickwright.
