# Build, check, and measure circuits

The **Circuit** tab shows both the physical layout and the simulated
electrical connections. Start with a gallery example, then change one part,
input, or connection at a time so you can explain what changed.

## Open a wired code example

In **Circuit → Examples**, search for **CrispLib LED PWM** or
**CrispLib L293D motor**. Open the example and choose a language.
The chooser shows the Uno used by those fixtures. Open **Code** to
edit the source and select **Run in Circuit**. The PWM example holds
each phase long enough to see the LED turn on and off in the board view.

Other programmed examples show a chip selector when they have more
than one runnable bench. A single-chip example shows its chip at
confirmation. The gallery’s **Example info** button explains the
choices before you load a circuit.

[CrispLib language bindings and device guides](https://github.com/CrispStrobe/CrispLib#circuit-peripheral-libraries)

## Measure a voltage divider

1. In **Circuit → Examples**, search for **Voltage divider**. Open the passive
   example with a 9 V source and two 10 kΩ resistors. Its catalog ID is
   `pc02-voltage-divider`.
2. Select **Sim** and use **Meter**. Measure between the resistor junction and
   battery negative. For equal resistors, the ideal reading is 4.5 V.
3. Keep the upper resistor at 10 kΩ and change the lower resistor, the one
   connected to battery negative, to 20 kΩ. Measure the same two points.
   The ideal reading rises to 6 V.
4. Save the circuit or project if you want to compare the original and the
   modified divider later.

The [divider lesson](../overlay/scratch-gui/examples/pc02-voltage-divider/intro.md)
shows the calculation and related experiments.

## Check wiring before running a program

Use **Circuit Check** to find missing or suspect connections. Inspect the
schematic to trace electrical nets and the breadboard to see where leads are
seated. A connection through a breadboard strip may have no individual
jumper. For an LED that stays dark, trace its supply, series resistor,
polarity, and return before changing the program.

On a programmed bench, check the device and profile in **Code**, then check
the pin or port that feeds the circuit. Look in **Controller** for device
output and **Debugger** for execution state when the target supports it.
See the [Code guide](CODE-WORKFLOWS.md) for source and profile switches.

## Restart after a simulation error

When Circuit shows **STOPPED — simulation error**, correct the control setting
or wiring, then click the green flag. The local simulation restarts at time
zero with that setting. Start a fresh meter or scope capture after it restarts.

In **An oscillator that switches itself on and off**, the **big bypass** switch
can cause a solver error. Turn the bypass off and click the green flag to
restore the steady carrier and quiet earphone. Open **Meissner oscillator with
comparator quench** to hear a circuit interrupt and restart its carrier.
[Original oscillator lesson](../overlay/scratch-gui/examples/lab-meissner-squegg/intro.md)
· [Comparator lesson](../overlay/scratch-gui/examples/lab-meissner-comparator-quench/intro.md)
## Run a program on the wired Z80 bench

Open a Z80 breadboard example with a port 0 output latch. Use the green flag
in **Blocks** to compile and run its current green-flag script. In **Code**,
the green flag and the blue Run button use the selected run profile. For
Pseudocode on this bench, choose the Z80 ROM profile.

The wired program leaves the selected right pane in place. Switch to
**Controller** when you need the serial terminal. Returning to **Circuit
Designer** brings back the board at the zoom and position you were using.


## Capture a waveform you can repeat

Open **RC low-pass filter on scope** to compare the input and the voltage
across the capacitor. Both channels use circuit ground. Keep the generator
settings, measurement points, and acquisition window with your notes.

For a repeatable acquisition, run the installed circuit package's CLI from
the [prepared Brickwright checkout](DEVELOPMENT.md#source-only-checks).

```sh
node node_modules/bw-circuit-ui/bin/bwc.mjs measure \
  overlay/scratch-gui/examples/50-rc-scope/circuit.json \
  --scope fg1.pos,gnd1.gnd --scope c1.a,gnd1.gnd \
  --duration 80ms --rate 100kHz --csv rc-trace.csv
```

The CSV has one section per channel. Compare the voltages over the same
period after the startup transient. With the example's 100 Hz input, expect
about 0.78 V peak-to-peak across the capacitor from a 5 V peak-to-peak input.
An unavailable capture calls for checking the circuit and probe selectors.
The [RC example notes](../overlay/scratch-gui/examples/50-rc-scope/EXPECTED.md)
explain the approximation. The [instrument manual](https://github.com/CrispStrobe/bw-circuit-ui/blob/master/docs/CLI-INSTRUMENTS.md)
covers acquisition limits, additional channels, and reference comparisons.

## Check an unmodified gallery example

```sh
brickwright circuit test pc02-voltage-divider --json
```

This command powers the checked-in circuit and runs its available functional
checks. Use `--smoke-only` for startup alone. Functional checks report
unverified when the fixture lacks evidence for the requested behavior.
Use **Save circuit** and the instrument CLI when measuring an edited circuit.
For a change to a shipped bench, follow the
[example authoring guide](CIRCUIT-EXAMPLE-AUTHORING.md).

## Exchange circuit files

Use **Import circuit…** for a supported foreign design and inspect the
import diagnostics before running it. Check terminal order, missing
models, component values, and connectivity after import or export. Use
**Save circuit** for circuit data, or save the `.sb3` project to keep the
circuit alongside Code, Blocks, and other project state.

See the [format and instrument workflows](https://github.com/CrispStrobe/bw-circuit-ui/blob/master/docs/WORKFLOWS.md)
and the [Circuit and CAD guide](CIRCUIT-CAD-CO-SIMULATION.md) when a circuit
drives a 3D assembly.
