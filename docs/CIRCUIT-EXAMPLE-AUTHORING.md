# Add or repair a Circuit gallery example

The shared Circuit gallery is authored in `sb3-creator/examples/` and
packaged in Brickwright under `overlay/scratch-gui/examples/`. Make the source
change in sb3-creator, then bring the reviewed revision into Brickwright.
For a change to the editor's loading behavior, work in Brickwright. For a
change to a shared part or electrical model, follow the
[repository ownership guide](DEVELOPMENT.md#find-the-right-repository).

## Find the exact circuit

1. Reproduce the problem from **Circuit → Examples**. Note the catalog ID,
   selected chip, and what you expected to see before and after **Run**.
2. Find the entry in the gallery's `index.json`. Read `files.circuit` for the
   authored layout. A named device in `benches` can select a different
   circuit file. A circuit-only exercise can have a comment-only program.
3. Check any declared program, ROM, or controller layout together with its
   circuit. A source change can require updating a pin binding or a bundled
   executable as well.

## Save the design and describe the observation

Export the bench with **Save circuit**. Keep the existing part IDs and
terminals where possible so wiring, probes, and their references still
resolve. For a breadboard example, check that each intended mounted part has
the correct board and lead-to-hole mapping. Verify both circuit connectivity
and placement on the breadboard.

Keep the catalog ID and asset paths stable when updating an existing example.
Update `intro.md` and `intro.de.md` when the required steps change. In
`EXPECTED.md`, record the input, where to measure, when to measure, and what
value or state to expect. State the initial and final output for a sequence.
For a blinking LED, check that it changes in both directions. For a display,
check the bus or text after the intended start action.

The runner can check an authored operating point using a fenced `assert`
block in `EXPECTED.md`. This example measures the non-rail node at terminal
`b` of resistor `r1`. The tolerance is in volts.

```assert
net r1.b V 5.13 +-0.05
```

See the [voltage regulator fixture](../overlay/scratch-gui/examples/23-voltage-regulator/EXPECTED.md)
for the complete example. Use a timed scenario when correctness depends on
switching, a transient, or a program. Keep the prose and checked values in
agreement.

## Adopt the source revision

After review, use a clean sb3-creator checkout at the exact revision to be
shipped. Run from the Brickwright checkout root.

```sh
npm run sync:examples -- --dir /path/to/sb3-creator --pin
npm run sync:sb3creator -- --dir /path/to/sb3-creator --pin
npm run sync:examples:check -- --dir /path/to/sb3-creator
```

Review additions, edits, and removed upstream files. The gallery and compiler
share the sb3-creator pin, so commit the resulting sync changes and pin
together. Follow the [build guide](DEVELOPMENT.md#build-the-web-editor) for
testing the assembled GUI. If the example's schematic cover changes, use the
[artwork generator](GALLERY-ARTWORK.md) for that ID.

## Verify the authored and device-specific benches

With the project's dependencies installed, run the focused circuit tests.
Here the regulator exercises a documented electrical value and the counter
exercises a specific STC12 bench with input and LED transitions.

```sh
npm run cli -- circuit test 23-voltage-regulator --json
npm run cli -- circuit test 05-counter --device stc12c5a60s2 --json
```

Check `rows` for the actual circuit file and separate `smoke` and `behavior`
results. A smoke pass means the circuit loaded, powered on, and advanced 1 ms.
Use `--smoke-only` for that startup check. The default command also requires
functional coverage. Authored operating-point assertions apply to the exact
authored circuit. Device variants need measurements on their selected bench.

In the assembled editor, open the same example over a different workspace.
Check the board, machine and profile after loading, then run the
documented action and verify the advertised output. Report the example ID,
device, file, stimulus, and measured result when submitting the repair.
