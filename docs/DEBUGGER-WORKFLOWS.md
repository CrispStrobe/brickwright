# Pause, inspect, and replay a machine

Open **Debugger** in the right pane for the selected machine. In the Circuit
workspace, **Settings → Workspace → Debugger** controls where the panel
appears. Use [Controller](CONTROLLER-WORKFLOWS.md) for the guest display and
input, and **Circuit** for signals and components on the attached bench.
For example loading, profile changes, or failed launches, use the
[app diagnostic log](DIAGNOSTIC-WORKFLOWS.md).

## Pause a running program

1. Select the intended machine in **Code** or load its bench in **Circuit**.
   Open the matching source or artifact and check the debugger's **Target**
   if that picker is available.
2. Use **Run** in Debugger to start or resume its session. For an explicit
   firmware run, stop the current session, choose **Load firmware file**,
   select an image built for the target, then press **Run**.
3. Use **Pause** and wait for the **paused** status before inspecting. Open
   **Under the hood** to see available registers, memory, or disassembly.
4. On a target with **Step instruction**, compare the program counter and
   registers before and after a step. Use **Stop** to end the session.

For a first 8051 firmware example, build the
[STC12 version of Blink an LED](../overlay/scratch-gui/examples/01-blink/program.bw)
with the [8051 terminal workflow](HARDWARE-WORKFLOWS.md#build-and-flash-stc-firmware).
Load the resulting Intel HEX file in Debugger. Start it, pause, and compare
the program counter with the first line in **Code at the program counter**.
Use the Circuit view to see the LED when the corresponding bench is attached.

## Choose where to stop

| What you want to inspect | Control |
| --- | --- |
| A supported block boundary in a compiled Blocks program | Right-click the block and choose **Pause here**. A `wait` or loop is a useful first boundary. |
| A machine instruction shown in the listing | Click its row in **Code at the program counter** to set or clear an address breakpoint. |
| A known code address for a one-time stop | Use **Run to address** when the target offers it. Enter the address in the form shown by the prompt. |
| The next change to a supported memory byte | Use **Watch a byte…** in **Watchpoints** where available. |

Use the debugger's paused status and current location to confirm the stop.
Some compiled Blocks routes stop only at yield points. An instruction address
belongs to the loaded firmware and machine, so recheck it after rebuilding or
changing targets. The byte watch in **Under the hood** reports changes,
including peripheral changes. Writing the same value leaves that watch quiet.

## Read execution state and output

Use the **Position** panel for the latest available location and the
**Registers** and **Memory** panels for what the target exposes. For 8051,
internal RAM and special function registers can use the same numeric
address. Check the memory-space selection when inspecting a byte.

Use **Serial** for a target with a debugger serial route. A writable console
offers an input field. Pressing Enter sends the line with a carriage return.
For a guest display, focus **Controller** before typing. If the view stays
blank, check whether the selected program actually writes serial bytes,
updates a display, or only drives the circuit's pins.

## Record, inspect, and replay

1. Open **History**. On a target that supports deterministic recording, use
   **Record** and then **Checkpoint** at a paused state you want to keep.
2. **Run** or step through the behavior of interest and pause again. Use
   **Read events** and **Older**, **Newer**, or **Latest** to inspect retained
   events. Selecting an event changes the inspection cursor.
3. Use **Go to selected** to move execution when replay is available.
   Use **Reverse Step**, **Reverse Cycle**, or **Reverse Continue** where the
   target and recording support that operation.
4. Add a **Bookmark** or **Note** to a retained event. Use **Export session**
   to save a `.bwdebug` recording and **Import session** to open it on a
   compatible attached target.

Pause before importing or exporting a session. Keep the firmware or guest
media you used alongside the recording so you can select the same target
again. Save the editable workspace separately as an
[`.sb3` project](PROJECT-FILES.md).

## Debug your own source in Code

On the routes below, you can debug the program you wrote, not just the
machine instructions. Click the gutter beside a line, or press **F9**, to set a
breakpoint, then select **Run**. Execution stops before that line runs. Use
**Step** to go to the next line, **Step into** to enter a call, **Step out** to
finish the current function, and **Run to cursor** to stop at the line you
clicked. The status line names each stop, for example `Ln 12 · breakpoint`.

| Machine | Languages |
| --- | --- |
| STC / 8051 | C, CrispBASIC |
| micro:bit simulator | MicroPython |
| In-app EM22 and EM44 consoles | ACK languages (C, Pascal, Modula-2, BASIC and others), Cowgol, CrispBASIC |
| Calliope mini 1.x, micro:bit V2 | CrispBASIC |
| Arduino Nano, Mega 2560, ATmega168P | CrispBASIC |
| RV32 console | C, CrispBASIC |
| Pico simulator | C (needs the updated compile service) |
| Z80 bench | C (needs the updated compile service) |
| ZX Spectrum 48K and 128K | C, CrispBASIC (needs the updated compile service) |
| CP/M library program (sieve) | C (needs the updated compile service) |
| ACK on CP/M (Z80 machine) | C, Pascal, Modula-2 and the other ACK languages |
| ACK on DOS (8086 .COM) | C, Pascal, Modula-2 and the other ACK languages |
| Eater 6502 (virtual board or wired circuit) | C (needs the updated compile service) |
| Code console | Python, with **Pause** while it runs and **Inspect** for variables |

Breakpoints belong to the program you built. If you edit the source, run again
to rebuild before the breakpoints apply. Some of these routes compile on a
configured service. If your installation has no such service, the Run action
for that profile is unavailable. Other machines still offer instruction
stepping in **Debugger**. The [Code IDE contract](CODE-IDE.md#source-level-debugging)
describes each route in detail.

## Check what the target supports

Stepping, watchpoints, recordings, and replay depend on the selected engine
and run mode. Use the controls and their status messages to see what the
attached target can do. **Step cycle**, where present, advances a target
cycle. **Step instruction** advances an instruction. Before requesting a
historical move, check that the recording still contains the event you need.

See the [emulator target matrix](TARGET-EMULATOR-PERFORMANCE.md) for target
coverage and the [debugger architecture](FULL-DEBUGGER-ARCHITECTURE.md) for
recording, timing, and replay semantics.
