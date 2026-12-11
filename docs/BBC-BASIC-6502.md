# Step from BBC BASIC into a 6502 or Z80 routine

To work with video RAM, jump to [Draw pixels on an Acorn Electron](#draw-pixels-on-an-acorn-electron).
For the portable Z80, jump to [Trace a Z80 register exchange](#trace-a-z80-register-exchange).

In the **Code** tab, choose **Scratch stage → BAS → BBC BASIC + NMOS 6502**.
The first selection opens **Multiply with USR and CALL**. If you already have a draft,
save it first and use **Examples** to select that lesson. Its BASIC loop assembles the
same routine twice per multiplier so that forward branches resolve on the second pass.
The 6502 adds the multiplier to the accumulator X times, stores the low byte and returns.

## Trace the first product

Use the shortcuts with focus in the editor. The debugger also has buttons for running,
stepping and stopping.

1. Put the cursor on line 22, `PRINT USR(entry) AND 255`. Press **F9** and **F5**.
   Execution stops before BASIC evaluates the expression. Press **F9** again to remove
   the breakpoint for later iterations.
2. Press **F11**. Line 8, `LDA #0`, has just executed. BASIC is still waiting for the
   result of `USR`. Each further **Step into** runs one instruction inside the routine.
3. Enter `&2007` in **After PC** and click **Continue**. The first `ADC #n%` has
   added 7. Clear that field or every trip around the loop will stop there.
4. Enter `&201F` in **On write** and continue. On line 17, the bytes `8D 1F 20`
   store the accumulator at that address. Both A and the highlighted RAM byte now
   read `2A` in hexadecimal, or 42 in decimal. The processor has used 63 cycles.
5. Clear the watch and click **Next BASIC** (**F10**). The first printed value is
   42 and line 23, `X%=10`, is next. **F5** finishes the program.

| Value on line 2 | First three output lines | Last three output lines |
| --- | --- | --- |
| `base%=7` | 42, 70, 0 | 54, 90, 0 |
| `base%=30` | 180, 44, 0 | 192, 64, 0 |

Try the second row. The program generates a new immediate operand from `n%` each
time the outer loop runs. For X = 10, the two products are 300 and 320. Only the
low byte survives, so the two results are 44 and 64.

## Trace a W65C02 bit branch

Select **Scratch stage → BAS → BBC BASIC + W65C02**. The first selection
opens **Branch on a bit**. The two profiles have separate drafts. Changing
CPU ends the current worker and clears the old breakpoints and watchpoints.

1. Type `&203F` into **On write** and run the program. The store on line 13
   writes 42 (`2A`) after six instructions and 22 cycles. Check for bytes
   `8D 3F 20` in the highlighted listing row.
2. Clear the watch. **Next BASIC** reaches line 18 after the first printed
   42. Continue to see the second 42 read from RAM.
3. Change `SMB3 &70` to `RMB3 &70` and run again. Bit 3 stays clear, so
   `BBS3` falls through and both results are zero. Save and reopen this
   project to repeat the changed branch.
4. For a closer look, set a watch on `&0070`. Stop on STZ, continue to the
   bit operation and step into BBS3. Compare the next PC for the two versions.

The W65C02 picker also includes all fifteen shared examples. Three other
W65C02 lessons use features that are unavailable on NMOS 6502.

| Lesson | Instructions to inspect | Printed values |
| --- | --- | --- |
| Select a subroutine by index | `JMP (targets,X)` and a word table | 10, 20, 30 |
| Set and clear a bit mask | `STA (&70)`, `TSB`, `TRB` | 63, 48 |
| Swap X and Y on the stack | `PHX`, `PHY`, `PLX`, `PLY` | 34, 12 |

## Double a five-byte real

Both 6502 profiles offer **Double a five-byte real**. Set **On write** to
`&0700` and run. The first argument points here via the two bytes at
`&0601`. The store increments the exponent, leaving `85 28 00 00 00`
in the temporary cell. **Variables** still shows 10.5 for `value`.

Choose **Next BASIC**. The return has updated `value` to 21 and cleared
the cell. Continue once for the second write, then again for 42.
Change the initial value to 3.625 and predict both results before running.

## Read a character from the screen

1. In either 6502 profile, open **Read back a screen character**. Clear any
   write watches, set **After PC** to `&FFF4` and run. Each `JSR &FFEE`
   sends one byte to OSWRCH. The sequence 31, 5, 2 moves the cursor to
   column 5, row 2, counting from zero. The program writes Hello there,
   then moves back to its first letter.
2. At the OSBYTE stop, read X and Y. X holds `48` in hex, the code for H.
   Y holds `07`, the text mode. Continue to see these as 72 and 7 in
   BASIC output. The debugger also shows the cursor and counts 13 MOS calls.
3. Replace Hello with World. Keep the string five characters long so the
   loop still sends the right number of bytes. X should now hold `57`
   in hex and BASIC should print 87.

## Read a name with OSWORD

Choose **Read a name with OSWORD**. **Input** opens with Ada and a line
break. Replace the contents with Grace and press Enter. Clear **After PC**,
watch `&0710` and run. OSWORD stores the first byte `47` (G) there, followed
by `72 61 63 65 0D`. Y is 5 because the length excludes the final carriage
return. Continue to see the greeting and length. If you reopen a saved
project, supply the name and line break again before running.

The [MOS service guide](../packages/crisp-basic/examples/assembler/MOS.md)
lists the seven entry points, the supported OSBYTE and OSWORD functions,
the virtual clocks and the text display commands. A service counts as a
single instruction taking six cycles. This models the return to the caller
and excludes ROM execution time.

## Explore the other examples

- **CALL with three references** passes a scalar, an array and a string. Watch
  `&0700` to see the temporary result. Clear the watch and step back to BASIC
  to see the caller's updated values. The output is `Sum: 42 42`.
- **Change an instruction** patches an operand in RAM. The listing identifies
  changed bytes and the debugger withholds a source highlight when it can no
  longer match the instruction to the assembled bytes.
- **Nested subroutines** shows stack use. The other examples cover carry, lookup
  tables, reversing bytes, bit counting, register results, finding a maximum,
  pointer arithmetic and a Fibonacci table.

In an assembler block, press **Ctrl+Space** to complete an instruction or label.
Hover over a mnemonic for its encodings and cycle counts. **F12** jumps from a
reference to a unique local label definition. Use the outline to find a label.
Enter one line per BASIC `INPUT` statement in **Input** before running.
Look in **Problems** for a rejected NMOS instruction such as `STZ`.

## Stops and lifetime

| Control | When execution pauses |
| --- | --- |
| **F9** or a click in the gutter | Before a BASIC operation on that physical editor line. Use the address control to stop on an instruction inside an assembly block. |
| **After PC** | After executing the instruction that started at the given hexadecimal address. The displayed PC can already point elsewhere. |
| **On write** | Immediately after a CPU instruction writes to the specified RAM address. |
| **F11** | At the next BASIC operation or just after one CPU instruction. |
| **F10** | At the next BASIC operation, subject to any intervening stop. |

Separate multiple addresses with commas or spaces. **Stop** or **Shift+F5** ends
the worker. Typing in the source editor, changing profiles or closing the Code tab
also ends the current session. To change one live Electron instruction while paused,
use **Edit operand** in the debugger. Continuing a paused run preserves the BASIC expression, registers, stack
and RAM. Each run has a private 64 KiB address space. The Electron maps RAM in the lower 32 KiB.

## Draw pixels on an Acorn Electron

Select **Code → Scratch stage → BAS → Acorn Electron · BBC BASIC + 6502**.
The first selection opens **Light eight pixels with one store**. To restore
the original lesson after editing, open it again from **Examples**.

1. Enter `&2009` in **After PC** and `&3000` in **On write**. Run once.
   The 6502 has loaded `FF` into A. The screen and the enlarged **Detail**
   view are black. OSBYTE 134 has already returned column 5 and row 2,
   matching the cursor readout. The routine saved those values at `&70`
   and `&71`.
2. Click **Step into**. On editor line 12, `STA &3000` changes the first
   display byte to `FF`. The eight leftmost pixels in row zero turn white
   before the routine returns to BASIC. The RAM view follows the watch.
3. Click the display or focus it and press an arrow key. **Detail** shows
   a 32 × 12 crop, the selected pixel's coordinates, the underlying byte
   and the physical colour. The RGB value uses 1 for red, 2 for green and
   4 for blue. White is 7. Blank scan lines in modes 3 and 6 have no byte.
4. Step twice. `&3001` now contains `81`, so only the outside two pixels
   of the next row are white. Addresses advance down eight rows before
   moving right. Select the ninth pixel on the top row to find `&3008`.
5. Continue. BASIC prints `Cursor 5 2` and `Byte 255`. Clear both stops and
   change `LDA #&FF` to `LDA #&AA`. Run again to see alternating pixels
   and `Byte 170`. Save the project and reopen it to check that the
   Electron profile and the edit return together.

### Five more experiments

Clear the previous stops before each lesson.

| Example | On write | What to try |
| --- | --- | --- |
| Paint eight colour bands | `&3A00` | Inspect the first two yellow pixels in mode 2. Continue for all eight bands. Changing the first table byte from `&03` to `&30` makes the top band blue. |
| Scan two keys | `&0070` | Select **Shift** and **A** before Run. At the stop, release **A** alone. Continue to compare `BASIC -1 -1` with `MOS 255 0`. |
| Tune the Electron | `&FE07` | Click **Play tone** to hear a short preview at 440.14 Hz. Set `n%=141` for an octave lower. |
| Return from a timer interrupt | `&0072` | Inspect the stack after the handler increments the byte. Step through `PLA` and `RTI`, then continue to see `IRQ 1`. |
| String art with a diamond | `&5940` | The first `88` in the right half of the diamond covers part of the BASIC drawing. Try `factor%=3` to change the curves. |

**Held keys** are switches. You can select several at once. The worker
samples the selected set on Run and each resume. Hover over a key for
its negative `INKEY` code. The **Input** box supplies a separate stream for
line input. Opening another example or switching profiles releases the
keys. With an ordinary source save, set the keys again after loading. An
explicit checkpoint also retains the latched switches.

The Electron profile executes mixed source without a ROM. Keep `DIM`
blocks in `&2000`–`&2FFF`. Screen memory starts at `&3000` in modes 0–2.
**Run** redraws at stops and on completion. The text transcript
tracks MOS text cells and the display shows pixels from RAM. In the ULA
register area the memory inspector records the last mapped writes.
A CPU read can return a different value, such as the interrupt status at
`&FE00`. Timer events use the model's guest clock. The IRQ example routes
the interrupt directly through the address stored at `&0204`–`&0205`.
The tone button plays a 400 ms square wave at the currently enabled pitch.
The profile does not boot cassette images or charge for ROM execution.

### Play, inspect and change a note

In **Examples**, search for **Starter · PIANO · EN** or **Starter · PIANO · DE**.
Each listing includes BASIC, editable assembly and the text for the selected
language. **Run** takes the scripted input in the debugger. For PIANO it
supplies A and exits with Q. **Play live** ignores the script and uses the keyboard.

1. Choose **Play live**. The display receives keyboard focus. Play A W S E D F
   T G Y H U J K. If focus moves, click the picture to play again.
2. Press **Pause**. Under **Variables**, look for `playPitch%`. Enter `&72`
   in **On write**, choose **Continue** and play A. The 6502 stops on
   `STA &72` with the original pitch 100, hexadecimal `64`. BASIC is waiting
   inside `USR(extra%)`.
3. **Step into** executes `CLC`. Try **Step back**, then **Step into** again.
   In **Edit operand**, select `ADC #0`, enter `48` and click **Apply**.
   The debugger changes both the assembled byte and the editor draft.
4. **Step into** now adds 48. A holds hexadecimal `94`, decimal 148. Clear
   **On write** and choose **Continue**. The note sounds an octave higher.
   Pause to inspect `playPitch% = 148` or play more notes and press Q to end.
   Save the project to keep the revised source.

**Edit operand** accepts a literal byte on a single assembled instruction
line. Enter decimal 0–255 or hexadecimal `&00`–`&FF` without the `#`.
An edit has no effect on instructions that already retired. The worker
checks the current bytes before applying a change. A refused edit leaves
the paused program available. **Step back** reconstructs a prior step
from a bounded recording of guest input. It cannot cross an accepted edit,
the end of the program or the recording limit.

### Choose how to run Electron

Use **Execution** in the Electron debugger. Switching execution keeps the
same draft and Examples gallery. Stop the current session before changing
the choice.

| Execution | How to use it |
| --- | --- |
| Interpreter (offline) | The default. Use F9 to break on BASIC lines, F10 to advance to BASIC, or inspect variables and arrays. |
| Wasm · WASI | Compile for WASI. Use F9 for a source breakpoint, F10 for BASIC and F11 for the 6502. Read scalars and array cells at BASIC stops. |
| Wasm · Brickwright | Use the same mixed debugger and Electron devices with the Brickwright compiler target. This profile has no attached GPIO circuit. |

Both Wasm choices use the [configured build service](../services/crispbasic-wasm/README.md#electron-debugger)
and require an isolated page with shared memory. The panel explains a missing
requirement before sending any source. Each new compiled run sends a BASIC
listing to that service. An explicit restore does so only if the browser
cannot reuse the saved build. For Starter lessons
the execution copy can include numeric clock, visit, tour and score values.
The new activity records travel to the local worker separately. Music,
drawings, typing statistics, closing text, keys and checkpoint histories
stay local during execution. **Stop** cancels
an outstanding build or worker. Source edits remain in the editor after a
build failure.

With **Run**, the initial Input box is sent once. **Play live** starts with
the keyboard instead. At a compiled pause, **Continue** reopens the live
display. F11 runs to the next guest instruction or input wait. The CPU
listing, register view, video, sound, heat map and **Edit operand** work
on both targets.

### Trace a PIANO note in compiled BASIC

1. Choose **Starter · PIANO · EN** in the teaching edition, then select
   either Wasm target. Find `playPitch%=USR(extra%) AND 255`. Click the
   gutter there or put the cursor on that line and press F9.
2. Choose **Play live** and press **A**. At the breakpoint the Variables
   pane shows `A% = 100`. The assignment is still pending. F11 executes
   `STA &72`. Look for hexadecimal `64` in A and in memory at `&72`.
3. Set **On write** to `&73`. For an octave higher, use **Edit operand**
   to change `ADC #0` to `ADC #48` and apply the change. Continue to the
   watched store. Expect `94` in hexadecimal, or 148 in decimal.
4. Save a checkpoint if you want to revisit the store. Press F10 to run
   through RTS. The next BASIC statement is SOUND. Inspect `playPitch%`
   for 148, or 100 if you kept the original operand. Clear the watch,
   continue and press **Q** to exit.

BASIC stops show the editor line, BASIC line number and call depth. Each
resume uses the current set of up to 64 editor lines. A breakpoint can
stop on successive statements separated by a colon. New breakpoints also
apply when set during a 6502 pause. F10 enters procedures and functions
and can first encounter an input wait, address stop or watched write.

To inspect an array, enter one zero-based index per dimension, separated
by commas, and choose **Read**. Bounds are inclusive. Reading a cell
does not advance the program. Previews show up to 16 cells per array,
128 cells total, with an ellipsis for more. The
[worked example](../packages/crisp-basic/examples/assembler/ELECTRON-COMPILED.md#step-from-basic-into-usr)
uses `score%(1)` and shows where the program stores a USR result.

### Continue a paused project

1. In **Play live**, pause or stop at a breakpoint or write watch. Choose **Save checkpoint**. Look for **Checkpoint in project** and check for any save error.
2. Use **File → Save to your computer** to download the project. The checkpoint includes the source history and typed input. Remove it before sharing anything private.
3. Load the project and return to the Electron debugger. Opening the file leaves the listing idle. **Restore checkpoint** starts a fresh worker, replays the session and checks the result before allowing Step, Step back or Resume.
4. **Remove checkpoint** keeps the listing. Editing the listing also detaches the previous checkpoint. Save a new one after a live edit.

For a compiled checkpoint, select the matching Wasm target first.
After you save, **Build saved in this browser** means the recording also
has a local copy of the compiled program. **Restore needs the compiler**
means only the recording was saved. For offline use, keep the same browser
profile, editor address and compiler configuration. Open the editor and
use the compiled debugger online once to warm its application cache.
The project file carries the recording. The executable Wasm stays local.
A different browser needs a matching compiler to reconstruct that build.

Restore checks the original listing and recording, reuses the validated
module or rebuilds it, replays each edit at its original stop and checks
the resulting machine state. Removing the checkpoint also requests deletion
of the matching local build. The browser keeps up to eight saved builds.
It may discard them earlier if storage is scarce or site data is cleared.
After a rebuild, save again to make that checkpoint available offline. A fresh
run compiles the current editor text, including accepted edits. **Step
back** reuses the existing build. It can rewind a single 6502 instruction
inside a longer Continue or return to a previous input wait.

The recording reconstructs the suspended BASIC expression and variables,
CPU registers, RAM, screen, simulated sound, pending guest input and
debugger history. Physical keys must be pressed again. Sound resumes on
a user gesture. The source recording covers up to 250,000 interpreter
events. The compiled recording covers up to 250,000 CPU instructions.
Both allow up to 8,192 requests. Source input and edits or the serialized
compiled journal have a limit of 1,048,576 characters. The whole Code document
must also fit in 512 KiB of UTF-8. A corrupt or incompatible recording can
fail to restore. The source remains available for a fresh run.

### Explore the Starter collection

Choose **Starter · INTRO · EN** or **Starter · INTRO · DE**, then **Play live**.
Press Space, enter a number and press Return. **Open and play** loads the
selected listing in the same language and edition. In the teaching edition,
3 opens PIANO and 18 opens BYE. Choose **Starter · INTRO · EN · Expanded**
for the longer programs. Press L on its welcome screen to change language.
Here 3 opens PIANO, 18 returns to the welcome screen and 19 opens BYE.
At the end of an activity, **Open and play** leads back to INTRO.
Each program starts its own worker. The menu links require an unchanged
listing from the gallery so edits stay in the editor. BYE counts each of the
17 activities opened live from this panel once, across both languages.
Switching profile or unmounting the debugger clears that count.

Expanded INTRO also carries the following progress between completed
activities, including a change of execution backend or language.

- Use **T** to set a time such as `12:05:04`. Play another activity and
  return to CLOCK. The clock advances during emulated runs and wraps at
  midnight. Pauses and compilation time do not advance it.
- Start the cassette or book tour. Finish the activity and return to
  INTRO for the next card. Guided activities can start on a special page,
  such as the wide PIANO keyboard.
- DODGEMS keeps separate best scores for streets and rings. Practice
  leaves the records untouched.

The handoff applies to the bundled gallery listings. It uses a prepared
copy with the same line numbers, leaving the editor text intact.
Expanded INTRO writes the selected menu, language and tour to `&78–&7A`.
The clock uses `&7C–&7F`, and DODGEMS uses `&80–&88`. Quitting INTRO
ends a guided tour and retains completed work. A saved checkpoint also
carries the starting records needed to reproduce that run.

### Save completed Starter work

Choose an **Expanded** example and **Play live**. Leave with the
activity's own quit command, usually **Q**. In TURTLE press **Q**, then
**Return**. A stop, cancellation or failed program leaves the last
completed record intact. Use **Save checkpoint** for an unfinished run.

Open **Starter progress** (**Starter-Fortschritt**) below the controls.

- **Save in project** takes a snapshot of the collection and the visit
  count. With the Electron profile active, choose **File → Save to your
  computer**. On reopening the `.sb3`, choose **Load from project**, then
  play the expanded listing you want. This works without a checkpoint.
  Save again to replace that snapshot after further changes.
- **Export JSON** downloads `Electron-Starter.json`. **Import JSON**
  replaces the session after validation. An import never selects a
  compiler, runs a program or overwrites the project copy.
- **Clear session** clears live progress and visits. **Remove from project**
  discards the saved copy. A paused checkpoint has its own **Remove
  checkpoint** control. Old downloads are independent copies.

| Activity | What comes back |
| --- | --- |
| PIANO | Up to 96 events with rests, durations, tempo, cursor, selection, undo and ear practice |
| TURTLE | Both drawings, pose, ink and pen, targets, stamps, command definitions and undo |
| SKETCH | Strokes, drawing tools, redo and the picture retained for undo after clearing |
| PATTERNS | Current recipe, step, unfinished digit and bookmarked recipe, including phase |
| KEYBOARD | Single-day practice totals, finger chart, course, layout and review plan |
| BUGZAP, MARSLANDER, GOMOKU | Records, flight and attempt logs, results and solved tactics |
| SOLVER, RIVERGAME | Maze, robot rule, puzzle settings and progress |
| MESSAGE, ISLAND, PLANETS | Tape tasks, sailing and wave settings, orbit model |
| GREETER, BIORHYTHMS, BYE | Aggregate counts, graph settings, closing message and undo |

GREETER names, dates entered in BIORHYTHMS and custom typing lines
are excluded from these records. Drawings and messages can still be
personal. Checkpoints include typed input. Review both before sharing.
The independent JSON reader accepts up to 256 KiB. Source, saved progress
and a checkpoint share the 512 KiB Code budget in a project.

The worker's optional `!&FC00` word stream is a teaching extension.
The host validates the record before transfer. Each activity reads only
its own fields after initialization. The editor commits the returned
record only after a normal exit. Freehand TURTLE coordinates are rounded
to one millionth of a unit. This is separate from physical Electron
memory, tape files and the standalone Assembly Lab.

**Held keys** stay latched during play. Physical keys also update the
Electron matrix, including several held at once. A quick tap reaches at
least one worker update. The text stream for `GET`, `GET$` and timed
`INKEY` is independent of the matrix. Tab leaves the display. Choose
**Send Tab** to leave an expanded KEYBOARD drill. Switching windows
pauses playback. A normal pause, breakpoint or stop silences
the audio. Continuous sound uses the Electron ULA and BASIC sound records.

After a live stop, expand **ULA and IRQ history** in the RAM pane to see
recent register writes, interrupt requests and handler entries. Each square
in the heat map counts recorded writes to one 256-byte page of display RAM,
from `&3000` through `&7FFF`. Select a square to inspect its bytes. A stronger
colour indicates more writes. The history uses device ticks, including the
model's estimated RAM and video wait times. The register panel shows CPU
instruction cycles separately. See the [supplier notes](../packages/crisp-basic/examples/assembler/ELECTRON.md)
for timing and hardware limits.

The same Examples gallery offers 38 teaching listings and 38
[expanded listings](../packages/crisp-basic/examples/assembler/ELECTRON-EXPANDED.md).
The 76 finite input paths cover one journey per listing. Try watching
`&0072` in expanded PIANO, pressing A and changing `ADC #0` to `ADC #48`.
Watch `&0073` to see pitch 53 rise to 101. The expanded activities use
host-side BASIC arrays and adapt MODE 9 art to MODE 1. Physical Electron
memory fit and exact device behaviour remain open.

The expanded listings come directly from the pinned supplier module.
Regenerate the teaching set after changing its pinned sources, then run
the debugger and editor checks.

```sh
node scripts/sync-electron-workshops.mjs
node scripts/sync-electron-workshops.mjs --check
node --test test/basic-6502-debugger.test.mjs test/basic-6502-profile.test.mjs
```

## Trace a Z80 register exchange

Choose **Code → Scratch stage → BAS → BBC BASIC + Z80 (portable)**.
This profile runs an editable listing in private 64 KiB RAM. Use the
separate **BBC BASIC (Z80)** machine profile for machine services.

1. Open **Multiply with EXX**. Press **F9** on editor line 12, numbered
   BASIC line 120. Press **F5** to stop at `PRINT USR(code%)`.
2. Clear that breakpoint with **F9** and press **F11**. After `LD B,n%`,
   BC reads 0600 and SP reads FFFC. **Stack** follows SP. The first
   two stack bytes are the return address, low byte first.
3. Set **After PC** to `&200B` and continue. The six additions have
   produced 42. The `EXX` instruction just exchanged BC, DE and HL with
   their alternate pairs. HL now reads 0000 and HL′ reads 002A. Elapsed
   CPU time is 170 T-states.
4. Choose **Next BASIC**. The routine cleared the high word and returned
   the product after 18 instructions and 190 T-states. Clear the address
   stop, change `n%=6` to `n%=9` and run again for 63.
5. Save the project and reopen it. Check that the portable profile and
   the edited operand are still selected.

| Other examples | On write | What to inspect |
| --- | --- | --- |
| Memory table | &2023 | The fourth multiple is &18. Continue for 6 through 48 in steps of 6. |
| Indexed bits | &203F | SET 5 changes &02 to &22. Replace SET with RES and inspect Z after BIT. |
| Stack and pairs | &FFFA | PUSH writes &34 and &12 in increasing address order. POP reads the pair into DE. |

Choose **Find the Z80 exponent** and watch `&0704`. The five bytes become
`00 00 00 28 84` after `INC (HL)`. Compare this with the 6502 lesson.
The Z80 stores its exponent last and uses a different bias. **Next BASIC**
returns 21 after six instructions and 80 T-states. Try 3.625 for 7.25.
The portable Z80 stores signed 32-bit whole values with a zero exponent
when passing them to a routine, so this exercise starts with a fraction.

The [portable Z80 guide](../packages/crisp-basic/examples/assembler/Z80.md)
describes the IX argument table and the signed result in HL and HL′. The
assembler accepts 696 canonical forms. The guest can run 661 of these by
default. Machine restart vectors, port I/O, HALT and interrupt returns need
a machine environment. The numbered multiply and table listings also run
unchanged on the BBCZ80 runner, booted CP/M and CPC.

## Save and reopen offline

Serve the built editor over HTTPS or localhost. For a first visit, let the service
worker install and reload once while connected. Open this profile, run the example
and open the Examples picker so the browser caches the lazily loaded modules.
Use **File → Save to your computer**. After disconnecting you can reload the
editor and use **File → Load from your computer** to open the `.sb3`. Return to
**Code** and run it or explicitly restore a saved checkpoint. Projects store
the active source, profile and any selected recording. A second browser
needs the editor and modules cached separately.

An optional panel may still be unavailable if it was never opened online.
A missing chunk on a worker-controlled page now checks the live editor
version before clearing any cache. An unreachable origin leaves the
cached editor and its service worker in place, even when Chromium
reports an online connection. The panel itself can still require a
connection to finish loading.

## Scope and checks

All four profiles use the [CrispBASIC source interpreter](../packages/crisp-basic/examples/assembler/INTERPRETER.md)
with a separate [6502 CALL convention](../packages/crisp-basic/examples/assembler/CALL.md).
Unsuffixed numbers use double precision. A `%` variable holds a signed
32-bit integer and an `&` variable holds a byte. A real `CALL` argument
uses five bytes in the selected processor's format.
The worker allows 100,000 BASIC statements
per scripted run, 100,000 instructions per guest call and one million instructions across
the session. Live Electron execution yields to the editor after at most
2,000 BASIC or CPU events. Pending input and the rolling text log each
hold up to 64 KiB in the source interpreter. The optional
[compiled host](../packages/crisp-basic/examples/assembler/ELECTRON-COMPILED.md)
uses a 2,000-operation slice for guest instructions and input or clock
polls and a separate deadline for unresponsive programs. The normal CrispBASIC, BBCSDL,
SDL web, Eater and Z80 routes retain their separate capabilities. The two 6502 CPUs encode
151 and 212 documented forms respectively. BRK, WAI and STP need machine
services outside the guest. Full BBC machine emulation, physical peripherals
and firmware export are outside these Code profiles.

From an integrated checkout with GUI dependencies, run the focused tests.
The last command expects a built GUI with the staged CrispBASIC assets.

```sh
node --test --import ./scripts/lib/register-gui-scope.mjs test/basic-6502-*.test.mjs test/code-language-bbc6502.test.mjs
node scripts/verify-code-language-service-browser.mjs
node --test test/stale-build-recovery.test.mjs
node scripts/verify-offline-chunk-recovery.mjs packages/scratch-gui/build
node scripts/verify-code-basic-6502.mjs packages/scratch-gui/build
```

The browser check closes the HTTP server as well as putting Chromium offline.
It checks registers, RAM, cancellation, recovery and the rendered canvas
before and after a store. It downloads one edited project per profile,
runs all 121 lesson combinations, edits and restores PIANO and reloads the app in an independently
warmed browser context before importing all four saved files. Set `BW_BASIC_6502_ARTIFACTS`
to a directory to keep the screenshots and edited projects.

## Change gravity in MARSLANDER

Choose **Starter · MARSLANDER · EN · Expanded** or its German edition.
Press **F** in live play. The game pauses for a vertical descent over
the pad. **1** coasts to a crash at 51.84 m/s. **2** burns the remaining
fuel and lands at 45.12 m/s. The two columns compare BASIC with the
editable 6502 routine. Free flight keeps its original physics.

For a repeatable debugger run, put `FNQ` in **Input**, set an F9
breakpoint on `CALL flight%` and press F5. BASIC has updated `labDown%`
to 1212. The 6502 value `cpuDown%` is still 1200.

1. Press F11 to reach `STA &7A`. In **Edit operand**, change `ADC #12` to
   `ADC #6` and apply. Save a checkpoint, stop and restore. The same store
   should remain highlighted.
2. Set **On write** to `&74` and continue. The low byte of speed is now
   `&B6`. Clear the watch.
3. Break at the first `IF labDiff%=0 THEN` after the call. Compare
   `labDown%` and `cpuDown%`. Dividing each by 25 gives 48.48 m/s and
   48.24 m/s. The [experiment notes](../packages/crisp-basic/examples/assembler/ELECTRON-EXPANDED.md#marslander-final-approach)
   explain the units and how to count work on each side.

## Three more editable comparisons

Select the **Expanded** edition in English or German. In live play use
the keys in the second column. In the compiled debugger, type the complete
sequence in **Input**. The BIORHYTHMS sequence starts with an empty line
to choose the sample dates.

| Experiment | Play live | Debug input | F9 breakpoint | Edit after F11 | On write | BASIC and 6502 |
| --- | --- | --- | --- | --- | --- | --- |
| [DODGEMS](../packages/crisp-basic/examples/assembler/DRIVER.md) | C, then 1–3. WASD records a drive, P repeats it. | `CWQ` | `CALL driver%` | `EOR #&00` to `EOR #&02` | `&74` | Cells 101 and 63 |
| [BIORHYTHMS](../packages/crisp-basic/examples/assembler/WAVE.md) | Return, F, then P for one period. | Return then `FNQ` | `CALL wavePlot%` | `ADC #128` to `ADC #136` | `&74` | Rows 128 and 136 |
| [MARSLANDER terrain](../packages/crisp-basic/examples/assembler/TERRAIN.md) | F, T, then 2 to brake and level out. | `FTAABQ` | `CALL terrain%` | `ADC #&00` to `ADC #&08` | `&80` | Sideways speeds 544 and 552 in units of 1/25 m/s |

Apply the edit and save the checkpoint. Stop and restore it. Continue to
the watched write, clear the watch, then stop at the first comparison
after the call. The variables are `driveCell%` and `cpuCell%`, `waveBasic%`
and `waveCpu%`, or `slopeVx%` and `chipVx%`. The side-by-side displays
read the two sets of values independently.

Projects saved with the previous six gallery listings can restore the
old code at the original line numbers. Only explicit checkpoint restores
recognise those templates. The picker opens the current edition.
The same check for permitted immediate byte edits applies to both versions.

## Check the compiled Electron route

With the integrated GUI dependencies installed, set `WASI_SDK_PATH` to
a WASI SDK 25 installation. Run these commands in the repository root.

```sh
BW_ELECTRON_MATRIX=1 node --test --test-concurrency=1 --import ./scripts/lib/register-gui-scope.mjs \
  test/basic-6502-*.test.mjs test/crispbasic-wasm-build.test.mjs
BW_ELECTRON_MATRIX=1 node --test test/basic-electron-compiled-matrix.test.mjs
BW_ELECTRON_MATRIX=1 BW_ELECTRON_DEBUG=1 node --test test/basic-electron-compiled-matrix.test.mjs
```

Each matrix builds all 76 listings for both targets through a loopback
service and compares instruction counts, `&72`, `&73` and saved records
with source execution. The debug pass also breaks on each Expanded USR,
restores the watched store and checks the return to BASIC.

To run the Chromium test, set the same loopback endpoint for both the
integrated build and test. The script starts and closes its own service.

```sh
export BW_CRISPBASIC_WASM_ENDPOINT=http://127.0.0.1:18087/compile
NODE_ENV=production npm --prefix packages/scratch-gui run build
BW_ELECTRON_BROWSER=1 node scripts/verify-code-basic-6502.mjs
```

The browser test restores all four edits offline on both compiled targets.
With the compiler and editor servers stopped it reloads the application
and reopens both terrain projects through the watched store. A separate
browser context runs all 19 English Expanded activities across alternating
targets. A warmed browser uses the source interpreter to reopen the combined
transfer. These tests cover the supplied input paths. Physical Electron RAM and exact
video and interrupt timing need separate checks.
