# Expanded Electron Starter workshops

Choose an **Expanded** or **Erweitert · DE** listing on the Electron
profile. Each of the 19 programs has an English and a German entry.
The 38 [teaching listings](ELECTRON-WORKSHOPS.md) are still available.
The two sets have separate source files on export and can be edited
independently.

Each expanded listing starts with a small NMOS 6502 routine. It stores
the input byte at `&72` and the result at `&73`. The BASIC program
uses that result in the activity. Set the write watch to `0072` and
play live. At the stop, step through the arithmetic, change a single
immediate operand, apply the edit, clear the watch and continue.
A watch left in place can trigger several times as the program redraws.

## Compare BASIC and 6502

Run `npm run package:assembler:comparisons` and open
`.build/CrispBASIC-6502-Comparisons.html` offline. The top menu switches
between the three expanded activities in English and German. Each notes
button opens instructions in either language.

| Activity | Play live | Trace | Watched result after editing |
| --- | --- | --- | --- |
| [DODGEMS](DRIVER.md) | C, then 1, 2 or 3. Record up to 24 steps and replay with P. | Trace steering | `&74` holds cell 63 instead of 101. |
| [BIORHYTHMS](WAVE.md) | Return, F, then P. Compare three periods with 1–3. | Trace plot | `&74` holds pixel row 136 instead of 128. |
| [MARSLANDER](#marslander-final-approach) | F, then 1 or 2. | Trace descent | The word at `&74` changes from 1212 to 1206. |
| [MARSLANDER terrain](TERRAIN.md) | F, T, then 1, 2 or 3. | Trace terrain | The word at `&80` changes from 544 to 552. |

A trace starts with a fresh machine and the current draft. Choose
**Step into**, then **Find** to select the operand. Type the number
suggested in the notes and choose **Apply edit**. Save the checkpoint
with **Save state**, then use **Open** and **Restore state** in a new page.
**Resume live** stops at the guest store. The RAM column updates before
the BASIC readback. Resume again to compare, then use **Clear trace stops**
to keep playing. A reset retains source edits. Reload the file for the
original listings.

The standalone lab uses the source interpreter. The [compiled tests](../../tests/assembler-comparisons-wasm.test.mjs)
build the same three listings with debug hooks and restore each edit
in a fresh worker on both WebAssembly targets.

## Four experiments to try

| Activity | Live experiment | What to inspect |
| --- | --- | --- |
| PIANO | Play A, Space, S. Press 3 and echo those three events in order. Try changing `ADC #0` to `ADC #48` before the first note. | Middle C starts at pitch 53 and moves to 101. The 96-place score stores a rest as a zero low nibble. The ear exercise tracks correct pitches and rests. |
| DODGEMS | Press W and N to drive north one step. Try `EOR #2` to queue south instead. Reset, pause and try T J I L F V. | The street steering code flips bit 1. The three-driver comparison on rings finds a first divergence at frame 13. V switches the displayed driver. |
| KEYBOARD | Press 1, then capital A. Stop at `&72` with 65 in A and the target 97 in X. Change `EOR #0` to `EOR #32`. | The comparison now returns zero, so the upper-case answer advances the drill. Tab and 9 open the progress report. F shows fingers and H shows the practice chart. |
| TURTLE | Enter `SQUARE`, then `GRID`, then `F 3; R 90; F 5` on separate lines. Try `EOR #1` for future strokes. | The free page keeps four strokes. The grid reaches (6,4) with two strokes. Ink 2 becomes ink 3. Z undoes a whole command. |

The [worker tests](../../tests/assembler-electron-expanded.test.mjs)
also reopen each of these four programs while paused inside `USR`,
reverse one step, apply an edit and complete the suspended operation.

## MARSLANDER final approach

Run `npm run package:assembler:marslander` with the development dependencies
installed. Open `.build/CrispBASIC-MARSLANDER.html` directly in a browser.
**Flight notes** explains the controls in English and German. **Trace descent**
starts the offline interpreter with F and N, breaks on the call, watches
`&74` and breaks again as BASIC compares the results. The live bar reads
the two guest bytes even before BASIC copies them back into `cpuDown%`.
You can use the same controls in the ordinary lab by selecting an expanded
MARSLANDER program.

Open **MARSLANDER · Expanded** or **MARSLANDER · Erweitert · DE** and press
**F**. The main flight pauses. You have 8 m of height, a downward speed of
48 m/s and enough fuel for five burns. Will that be enough to land?

- **N** coasts for 20 ms. **B** requests thrust for 20 ms. Watch the two
  columns as the BASIC and 6502 routines calculate the next state independently.
- **1** resets and coasts to contact. **2** resets and keeps requesting thrust.
  The engine stops when the fuel runs out. The experiment stops at the first
  contact in either column. A speed of exactly 50 m/s counts as a crash.
- **R** resets the comparison, **F** returns to the game and **Q** quits.
  The comparison never spends your main flight's fuel or changes its score.

### Change gravity in one column

1. Enter the comparison, set a write watch on `&7A` and press **N**.
   In Code you can also break on `CALL flight%`. At that line BASIC has
   updated `labDown%` to 1212. The previous `cpuDown%` is still 1200.
2. Step to the 6502 store `STA &7A`. Replace `ADC #12` with `ADC #6`
   and apply the edit. Follow `STX &74` and `STY &75` to see the two
   bytes of speed. A watch on `&79` stops after the result is written.
3. Clear the watch and return to BASIC. After `PROCflightRead`, the 6502
   speed is 1206 (48.24 m/s) and BASIC shows 1212 (48.48 m/s).
   `labDiff%` records the first tick that differs. Reset and try a burn.

Each velocity unit is 1/25 m/s and each altitude unit is 1/1250 m.
In 20 ms, one velocity unit moves the ship by one altitude unit. Gravity
of 24 m/s² adds 12 to speed, thrust of 72 m/s² subtracts 36 and consumes
one fifth of a fuel unit. Speed at `&74–75` and height at `&76–77`
are signed little-endian words. `&78` counts fifths of fuel and `&79`
reports flying (0), landed (1) or crashed (2). This experiment holds the
ship level directly over the pad. Free flight retains drift, rotation,
terrain, and its original floating-point physics.

| Unedited run | Ticks | Contact speed | Result | BASIC statements | 6502 instructions | Modelled cycles |
| --- | ---: | ---: | --- | ---: | ---: | ---: |
| Coast (1) | 8 | 51.84 m/s | Crash | 42 | 211 | 584 |
| Burn (2) | 9 | 45.12 m/s | Landed | 58 | 298 | 796 |

The [source tests](../../tests/assembler-electron-expanded.test.mjs)
count statement events inside `PROCflightBasic` and guest instructions
and cycles inside `CALL flight%`. Display, input and data transfer are
excluded. These units cannot establish a hardware speedup.
The [compiled tests](../../tests/assembler-marslander-wasm.test.mjs)
restore a live edit inside the call on both targets.

## Other workshops

| Listing | Try this | 6502 role |
| --- | --- | --- |
| INTRO | Space, 3, Return. On the welcome screen L changes language. | Convert the chosen number to a zero-based index. |
| CLOCK | Enter 10, 09 and 35 on separate lines. Press 1 or 2. | Offset the second hand independently of the digital time. |
| SKETCH | Draw with WASD, change ink, undo and use G to fill. | Remap the stored colours when replaying strokes. |
| MARSLANDER | Start an expedition with E. X tilts and Space gives thrust. | Set the angle per turn. F opens the [descent comparison](#marslander-final-approach). |
| BIORHYTHMS | Enter 28/02/2024 and 01/03/2024. Try 1, N and Z. | Compute the wave period from the wave number. |
| GOMOKU | Choose 1, move right and place a piece with Space. | Remap the move column on the 19 by 19 board. |
| MESSAGE | Use lowercase l to enter the tape exercise. | Turn lowercase commands into capitals. |
| PATTERNS | Type 34, save with S, change family with F and compare with B. | Add the first digit to the turn angle. |
| BUGZAP | Press C, X and Space. | Adjust the initial beam height. |
| ISLAND | B shows the boat, T changes the wind, 2 sets dusk. | Offset the moving boat vertically. |
| PLANETS | Try V, 4 and E. | Calculate the four model radii during setup. |
| GREETER | Enter ada and press G. | Capitalise the initial. |
| RIVERGAME | Type C 0 F C G 0 C without spaces. | Switch the farmer's bank on each crossing. |
| SOLVER | Use lowercase d, w and n. | Normalise commands before stepping the search. |
| BYE | L opens the editor. E edits the text. S steps, R runs and Return shows the finale. | Transpose the closing loop. |

## Sources and limits

The [adapter](electron-expanded.mjs) uses the original BSD-3-Clause
CrispBASIC listings at [527d59be](https://github.com/CrispStrobe/crispbasic/tree/527d59becf972c250f39c1716bb75418448216e4/examples/electron-starter).
The [pinned copy](electron-expanded-source.mjs) works offline in the
assembler branch. A checkout holding that commit can reproduce the copy
with `node scripts/sync-assembler-expanded.mjs`. The adapter sets
`lang%` in BASIC, keeping both versions of each `FNtr$` phrase in the
exported source. The Electron teaching font includes Latin-1 German letters.

- The expanded activities run in the source interpreter and on both compiled targets. They
  retain the longer algorithms and use host-side BASIC arrays, with up
  to 16,384 cells per machine. This does not establish that a listing fits
  in the RAM of an original 32 KiB Electron.
- MODE 9 artwork is adapted to MODE 1, with three foreground inks and
  a background. Some ink choices share a visible colour. The renderer
  supports positioned VDU 5 glyphs, filled triangles, background spans,
  flood fill and axis-aligned ellipses. These extensions have behavioural
  checks. Exact firmware rasterisation and physical timing remain open.
- BUGZAP maps a second sound voice to the available channel. The live
  timing model approximates hardware. Long comparisons may span many
  debugger slices.
- Expanded INTRO keeps menu numbers 1–17, 18 for the welcome screen and
  19 for BYE. A selection returns a local identifier in `starter$`.
  File-based CHAIN is disabled. Each activity starts in a fresh machine.
  The standalone lab keeps clock practice and tour position local to
  INTRO. The Brickwright Code panel connects these workers using the
  selected activity, language, visit count, clock, guided tour position
  and the street and ring records in DODGEMS.

## Continuing in Brickwright

Finish an expanded activity with its own quit command. Return through
INTRO or open its other language from the gallery. The host restores
that activity's record after its variables and arrays are ready.

- PIANO keeps the score and undo copy, including rests and note lengths.
- TURTLE keeps both drawings, pen positions, undo histories and named
  shapes. SKETCH retains gestures, tools and redo.
- PATTERNS retains the live design and its bookmark. KEYBOARD retains
  single-day practice totals, layout and review intervals.
- Other records include flight and driving results, tactics, maze edits,
  puzzle progress, model settings and the editable closing message.

Brickwright owns the activity schemas. The [live worker port](ELECTRON-COMPILED.md#local-starter-data)
carries one activity at a time. The standalone lab continues to run
listings independently. A paused checkpoint can include names and
other typed text even when the activity record omits them. Review a
project before sharing it.

Run `node --test tests/assembler-electron-expanded.test.mjs` for all
38 scripted and live paths, INTRO selection and representative edits.
These checks cover selected journeys through each activity.
