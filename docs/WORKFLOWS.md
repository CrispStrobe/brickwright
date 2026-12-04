# Brickwright application workflows

A Brickwright project brings together a program, its target, and the parts of
the workspace that observe or control it. Set the target and profile before
running source. Use the [terminal guide](CLI.md) for the corresponding
headless workflows.

## Build and measure a circuit

The [Circuit guide](CIRCUIT-WORKFLOWS.md) walks through a voltage divider,
a repeatable scope capture, and file interchange.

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

The [Code editor guide](CODE-WORKFLOWS.md) covers machine and profile
switches, source files, and Controller output.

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
| Blocks, pseudocode, Python, JavaScript, and supported conversion subsets | [Text and Blocks conversion](CODE-WORKFLOWS.md#convert-between-text-and-blocks) |
| ACK C, Pascal, Modula-2, BASIC, Fortran, Occam, or Algol 68S | [ACK execution profiles](ACK-EXECUTION-QUALIFICATION.md) |
| BBC BASIC source with CrispBASIC | [Supported profiles and terminal builds](ACK-EXECUTION-QUALIFICATION.md), [CrispBASIC documentation](https://github.com/CrispStrobe/crispbasic/tree/main/docs) |
| Cowgol source and intermediate EM modules | [Terminal compiler guide](CLI.md), [Cowgol documentation](https://github.com/CrispStrobe/cowgol/tree/main/doc) |
| MakeCode or MicroPython firmware and projects | [MakeCode import and export](MAKECODE-WORKFLOWS.md) |

## Boot or debug a machine

Use the Code file menu for a supported executable, or open **Manage
machines…** to boot a guest from disk. Use **Controller** for the guest display
and input, and **Debugger** to inspect a supported target. The
[machine guide](MACHINES.md) covers each loader, required media, and terminal
commands for inspecting a machine configuration.

## Build and control a robot

The [Robot Lab guide](ROBOT-LAB-WORKFLOWS.md) covers gallery programs,
model connections, building, and recording measurements.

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

Choose the exact device in **Code**. Use the
[hardware guide](HARDWARE-WORKFLOWS.md) to select a download, flash, or
connection workflow for the device. For logic synthesis, pin bindings, and
FPGA programming, see the [Tang Nano guide](TANG-NANO.md).

## Work through a lesson

Open **Lessons** to find a guided exercise, then open its workspace. Use the
lesson to predict a result, run the experiment, and compare what you observed.

- [Logikus Lab](LOGIKUS-LAB.md) uses ideal switches and lamps to test a wired
  logic design across its inputs.
- [CARDIAC Lab](CARDIAC-LAB.md) lets you step a small decimal computer and
  follow each memory and register change.
- The [MakeCode guide](MAKECODE-WORKFLOWS.md) explains how to open a project or firmware
  cartridge and which parts of it can run or be edited in Brickwright.
