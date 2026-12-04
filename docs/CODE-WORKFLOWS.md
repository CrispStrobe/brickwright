# Work with source in the Code editor

The Code editor brings together three choices. Check all three before running
a program or searching for an example.

| Choice | What it controls |
| --- | --- |
| **Machine**, such as Scratch Stage, Arduboy, or Z80 bench | The environment in which a route can run and the board or guest available to Controller |
| **Language tab**, such as Pseudocode, C, or BASIC | The source displayed in the editor and the actions available for it |
| **Profile** or selected **Run** action | The compiler or interpreter, the expected source dialect, and where the result will run |

## Run a first example

1. Select **Scratch Stage** in **Code**, then open the **C** tab.
2. Open **Examples** and search for **Print 42 in EM22**. Use the full
   catalog if the quick list has a different profile selected. Choose the C
   variant and accept a machine or profile change if prompted.
3. Use **Run**. Read the output in **Controller** and the execution status
   in **Code**.
4. Change the example's number and run it again. Use **Download** if you
   want to save the linked EM image. You can reopen that image through
   **Run linked EM image…** in the Code file menu.

The quick Examples picker uses the current editor context. Open the full
catalog to search across machines and languages. If a lesson has multiple
variants, choose the one for your intended machine and profile. Save your
current source or project before opening a different example. See the
[gallery guide](EXAMPLE-SURFACES.md#find-a-code-example) for the full library's
filters.

## Switch machines or profiles

1. Save your work. Use **Save code as…** for a source file or save the project
   as an `.sb3` if you also need its blocks, circuit, or artwork.
2. Choose the destination machine and check the visible language and Run action.
   When a circuit uses the old controller, read the circuit-change prompt.
   Depending on the available pin mapping, Brickwright can offer to rewire
   mapped pins or remove the old controller and keep the rest of the circuit.
3. Load a matching example or open source written for the destination.
   Firmware may depend on board-specific libraries, pins, and startup code.

For example, after running **Draw concentric circles** on **Arduboy**, switch
to **Z80 bench** and select **Run C on Z80**. If the editor still contains
the Arduboy2 sketch, Code reports a source-target mismatch. Open **Move a
dark position along eight LEDs** for the Z80 circuit route, or return to
**Arduboy** to run the sketch you saved.

A profile change on the same machine can also change the compiler and what
the program drives. On the Z80 bench, **Find the greatest common divisor**
uses ACK and a console. **Move a dark position along eight LEDs** uses the
SDCC circuit route. Load the example for the route you want and check its
profile before running it.

## Find the output and save the right file

| What you need | Where to find it |
| --- | --- |
| Compiler messages, source diagnostics, or a run status | **Code** |
| Guest console, graphics, or board controls | **Controller** |
| LED changes, voltages, or pin activity on a wired bench | **Circuit**, or the matching Controller view when available |
| Registers, breakpoints, or stepping on a supported target | **Debugger** |
| An editable source file | **Save code as…** |
| A compiler artifact, such as a linked EM image or a firmware file | The applicable **Download** action |

Use **Stop** before switching routes during a run. If Controller shows an
unfamiliar widget or a blank display, check the selected machine, the
example's Run profile, and the status in Code. For a circuit profile,
check that the corresponding bench is open and look at the connected
outputs. For a disk guest, follow the [machine guide](MACHINES.md).
The [Controller guide](CONTROLLER-WORKFLOWS.md) explains surface selection and
widget bindings.
If the selected profile or machine still behaves unexpectedly, record the
switch and the next Run with the [diagnostic log](DIAGNOSTIC-WORKFLOWS.md).

## Convert between text and blocks

Use **From blocks** to read the current Scratch project into Code. Open a
language tab to see the generated view when that conversion is supported.
Editing a generated view makes the edited text the source for subsequent
editor conversions. Export the original first if you need both versions.

Use **To blocks** to build Scratch blocks from supported source. Review the
conversion report, especially when it identifies a statement or library
that has no equivalent. A Run profile can accept constructs outside the
conversion subset. Check the report before relying on a converted project.
The [sb3-creator workflows](https://github.com/CrispStrobe/sb3-creator/blob/main/docs/WORKFLOWS.md)
explain the readers and target contracts.

## Check a language or target

- [Language and device matrix](generated/LANGUAGE-DEVICE-MATRIX.md) lists the available combinations and toolchains.
- [ACK execution profiles](ACK-EXECUTION-QUALIFICATION.md) describe native and EM routes, guest output, and artifact limits.
- [Code source and execution reference](CODE-DOCUMENT-INTEGRATION-2026-11-27.md#source-and-execution-contract) describes source ownership and project persistence.
- [MakeCode workflows](MAKECODE-WORKFLOWS.md) cover imported projects, Arcade games, and board firmware.
- [Hardware workflows](HARDWARE-WORKFLOWS.md) cover transferring a program to a physical device.
