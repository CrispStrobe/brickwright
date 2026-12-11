# Play and edit Electron Starter in the Assembly Lab

Build the [single-file lab](ELECTRON.md) with `npm run package:assembler -- --live`.
Open `.build/CrispBASIC-Electron-Live.html` offline. The lab selects PIANO
and preloads a write watch on `&0072`.

## Change the pitch of a note in flight

1. Choose **Play live** and press **A**. The lab stops after `STA &72`.
   Look for `note%=0` in BASIC, `A=64` in the CPU and `64` in zero page.
   The two hexadecimal values both mean 100 in decimal.
2. Choose **Step into** once to clear carry. The CPU now points to
   `ADC #0`. Change that line to `ADC #48` and choose **Apply edit**.
   The operand changes from 00 to 30 in the assembled bytes.
3. Clear the write watch and choose **Resume live**. The same pending
   key plays one octave higher. The routine stores 148 in `&73` and BASIC
   displays `Pitch 148`. The keyboard marker still shows the key pressed.
4. Play **S**, **D** and **F**. Pause to inspect `playPitch%` or edit the
   immediate again. **Q** ends the performance. Use **Save .bas** to keep
   the modified program.

**Play live** reads the focused display. **Trace 6502** restarts with the
example's scripted input and stops on the routine's write to `&72`.
**Continue** completes the supplied trip through the program. If you
change that input, a routine may run several times or never be reached.

## Start from the menu

Choose **INTRO** or **INTRO · DE** and **Play live**. Press Space to
open the menu. Enter a number and press Return, for example **3** for
PIANO. **N** and Return change pages, **D** and Return repeat the
demonstration. Finish the activity to return to INTRO. Each launch
starts fresh execution. The lab keeps separate editor drafts per lesson.
BYE counts the distinct activities opened live on this page, once per
activity across both languages. Reloading the page clears that count.

The launcher validates the number in BASIC. The 6502 converts it to a
zero-based index. The lab opens the matching built-in lesson in the
launcher's language. An exported INTRO listing on its own leaves the
selected identifier in `starter$`. It does not load files from disk.

| Choice | Activity | Experiment |
| --- | --- | --- |
| 1 | CLOCK | Enter hours, minutes and seconds on separate lines. Press Q to double the seconds for a marker. |
| 2 | SKETCH | Use WASD, change ink with 1 to 3, then Q to stamp the last pen position. |
| 3 | PIANO | Transpose the next note by changing the immediate operand as above. |
| 4 | MARSLANDER | A and D apply the returned tilt angle. W gives thrust. R resets the flight. |
| 5 | KEYBOARD | Press Space. Type some lowercase letters, then Q. The bar counts correct characters. |
| 6 | DODGEMS | Steer with WASD or arrows. Try `EOR #2` in place of `EOR #0` to reverse the controls. |
| 7 | BIORHYTHMS | Enter 28/02/2024 and 01/03/2024. The meter counts two elapsed days. Try 64 days to see the mask wrap. |
| 8 | GOMOKU | Move right and press Space. The CPU packs row 5 and column 6 into `&56`. Wait for the reply or press R to restart. |
| 9 | MESSAGE | Press a lowercase letter. The CPU clears bit 5 and BASIC prints the result. Press another key to finish. |
| 10 | PATTERNS | Let the design finish. Q runs the palette routine. Change the colour number and replay. |
| 11 | BUGZAP | Press Space. The routine sets the starting height of the moving point. R starts over. |
| 12 | ISLAND | Wait for the boat to move and press Q. Compare the marker with the boat's position. |
| 13 | PLANETS | Press Q. The CPU draws the five groups of stars. Change the spacing from 8 to 16. |
| 14 | GREETER | Type a name in lowercase and press Return. Follow the first character through its CALL descriptor. |
| 15 | RIVERGAME | Lose with F. Restart with R. Type C, 0, F, C, G, 0, C and Q to measure seven crossings. |
| 16 | TURTLE | Type F 200 and L 90 on separate lines. Finish with Q and Return for the stamp. |
| 17 | SOLVER | Move with WASD. Use B and E to move endpoints. Q marks the starting column. |
| 18 | BYE | Press L, E and type a message. Return accepts it. Use the arrows to change the repeat count and pitch. S steps through the loop, R plays it, U reverses an edit and Return starts the finale. |

## Source and checks

The [builder](electron-starter.mjs) adapts 17 activities and INTRO
from the [classic sources](electron-classic-source.mjs) pinned at
[a84bcaf2](https://github.com/CrispStrobe/crispbasic/tree/a84bcaf2f033fb19a8e808b00b820a7bac338f92/examples/electron-starter).
Run `node scripts/sync-assembler-classic.mjs` with that commit available to
regenerate the snapshot. Building the lab itself needs no Git history.
It adds [BYE](electron-bye.mjs) from the expanded Starter collection
at [7280bd8c](https://github.com/CrispStrobe/crispbasic/blob/7280bd8c30b1b355f3cef854fce8b606aec68f36/examples/electron-starter/bye.bas).
That gives 18 activities plus INTRO in each language. The builder
leaves the portable listings unchanged. Each generated program is ordinary editable
BASIC with an embedded NMOS 6502 routine. The [German text](electron-german.mjs)
replaces whole quoted phrases at build time. BYE retains its bilingual
`FNtr$` and sets `lang%` at the top of the listing. The programs use printable
ASCII for the teaching font. The German and English files work independently.

The game palettes use four physical colours. ISLAND draws its sails in
horizontal spans. GOMOKU uses IF tables for two CASE statements. KEYBOARD
uses a graphics mode to draw its progress bar. The assembly interpreter
stores BASIC variables and arrays outside the guest CPU's 32 KiB of RAM.
Use `withAssembly(id, classicSource(id), lang)` for these shorter lessons.
The [expanded workshops](ELECTRON-EXPANDED.md) have separate sources and input sequences.
The lab does not emulate a tape drive or persistent learner records.

Run `node --test tests/assembler-electron.test.mjs` for the watch values,
final screens, individual live keystrokes, menu choices, timed game
restarts and the PIANO edit. Run `npm run test:assembler:browser` for
offline interaction with the packaged editor.
