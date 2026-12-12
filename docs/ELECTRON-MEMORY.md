# Electron Starter in a 32 KiB Acorn Electron

**All 18 activities and INTRO run in English and German on an emulated
32 KiB Electron.** Each [guided cassette tour](#intro-and-sequential-tours)
loads 37 programs in sequence, ending back at INTRO with 18 visits.
The [standalone ports](#eighteen-standalone-ports) also run individually.
Four start in MODE 1, thirteen in MODE 4 or 5, and KEYBOARD in MODE 6.

In **Code → BAS → Examples → Examples library**, filter by **Acorn
Electron**, expand an activity and choose **EN** or **DE**. Run
[in the editor with local ROMs](ELECTRON-ROM-RUNNER.md) or use **Export
UEF** to take the edited BASIC II listing to an external emulator with
your ROMs. For a [project edition](ELECTRON-PROJECTS.md), use
[Transfer work](ELECTRON-TRANSFER.md) in a modern profile to exchange
the separate data tape.

This experiment uses [Brickwright's ASCII listings](../scripts/probe-electron-profiles.mjs)
generated from CrispBASIC revision `986aa687`, including the packed SOLVER.
It boots a 32 KiB Electron in ElkJS with the stock Electron OS and BASIC II.
It uses no historical cassette. The results concern the project's own programs.
The [original slim listings](#what-actually-happened-on-run) all failed
unchanged in BASIC II. The measurements below distinguish those inputs
from the working ports.

## Eighteen standalone ports

All [36 standalone listings](../examples/electron-basic-ii/) use the BASIC II
ROM for tokenization and execution. They select the mode before PROCmain,
use numbered branches and BASIC II string functions, and draw with the
Electron's VDU and plotting calls. Programs using arrows temporarily set
OSBYTE 4 to deliver key codes and restore its previous value on normal exit.

| Activity | Initial mode | Program bytes EN / DE | Smallest gap at a key EN / DE | Frames to first key EN / DE | Checked response before Q |
| --- | ---: | ---: | ---: | ---: | --- |
| MESSAGE | 1 | 4,532 / 4,576 | 3,915 / 3,871 | 241 / 241 | Space revealed the five side B activities. |
| BYE | 1 | 4,623 / 4,654 | 3,876 / 3,843 | 49 / 49 | N suggested changing the clock hand. |
| CLOCK | 1 | 7,332 / 7,370 | 766 / 727 | 154 / 155 | A blank answer at Hours drew the noon display. |
| BIORHYTHMS | 1 | 7,182 / 7,217 | 730 / 701 | 774 / 773 | A blank start date selected the leap day example and reported day 59. |
| PIANO | 4 | 13,026 / 13,069 | 3,536 / 3,491 | 117 / 117 | A S recorded two notes. P replayed both pitches. 3 A S completed the phrase. |
| GOMOKU | 4 | 14,373 / 14,371 | 1,663 / 1,665 | 65 / 65 | T D W Space won the first guided puzzle at K10 and played the move sound. |
| PLANETS | 4 | 13,057 / 13,056 | 3,759 / 3,748 | 194 / 195 | 2 hid the moon completely. J stepped forward to the first partial view. |
| PATTERNS | 5 | 10,297 / 10,317 | 7,691 / 7,673 | 35 / 35 | 1 2 selected the fan and S saved the design for comparison. |
| ISLAND | 5 | 13,790 / 13,823 | 1,766 / 1,732 | 131 / 131 | 2 W K K Return reached the second task. S G L U requested a route, moved and rewound. |
| GREETER | 4 | 14,221 / 14,378 | 1,471 / 1,271 | 46 / 47 | T taught a greeting. Returning as ada found Ada's page. A new priority rule won the first prediction. |
| RIVERGAME | 4 | 14,986 / 15,090 | 2,504 / 2,401 | 75 / 75 | H suggested the chicken. F left an unsafe pair. U undid the move. C 0 F C G 0 C completed a shortest route. |
| BUGZAP | 4 | 15,430 / 15,511 | 994 / 914 | 53 / 54 | T 3 predicted 170 points in 360 simulated ms. Space J J hit on tick 18. M entered the relay. |
| MARSLANDER | 4 | 15,710 / 15,772 | 1,025 / 971 | 77 / 77 | M showed 3,000 points. Z Z Z exceeded the tilt limit. R 2 showed a safe touchdown without a delivery. |
| KEYBOARD | 6 | 16,253 / 16,284 | 1,197 / 1,166 | 110 / 111 | 6 and `aAAAa` completed the Caps lesson. D advanced a day. The history showed a clean lesson and the coach offered `a` for review. |
| SKETCH | 5 | 9,651 / 9,643 | 2,187 / 2,196 | 177 / 177 | B K K Return drew a box. The test filled, undid, redid, cleared and restored the picture. |
| DODGEMS | 4 | 13,384 / 13,449 | 2,193 / 2,126 | 121 / 122 | J scored six points. U rewound but kept the record. T J 4 I N locked the crossing to ring 3. |
| TURTLE | 5 | 12,341 / 12,406 | 2,434 / 2,365 | 41 / 41 | GRID then `F 3;R 90;F 5` reached the first target. Z undid the command. |
| SOLVER | 4 | 12,348 / 12,429 | 1,616 / 1,571 | 140 / 140 | The test stepped the search, hit a wall, asked for a hint and completed a shortest route on map 4. Z undid the last action. |

Program size is TOP minus PAGE after ROM tokenization. The gap in bytes
is the live BASIC stack pointer minus the next free address when GET or
INKEY asked for a key on the short path. Deeper paths can leave less.
The first-key column counts ElkJS frames from RUN or the last line input. The counts
exclude entering the program. BIORHYTHMS takes about 15 seconds to draw
at 50 frames per second even with per-cycle lookup tables.

Separate [data cassette editions](ELECTRON-PROJECTS.md) of PIANO, SKETCH,
SOLVER, PATTERNS, TURTLE, KEYBOARD and DODGEMS save learner projects. The table covers the
standalone programs, and the tours use their own visitor editions.

An earlier CLOCK port took 1,530 frames for its initial English dial.
The final version reads quarter-circle tick positions and the twelve
label coordinates from DATA, then updates the second hand with XOR.
The earlier MODE 1 benchmark measured 22 frames for a hand update. The hour and
minute hands advance at minute boundaries. The large digits still redraw
more slowly. MESSAGE uses octagonal reels with precomputed hole offsets.

Additional runs reached the English CLOCK digit view, challenges and
hint, the German BIORHYTHMS explanation of crossings, and the German
MESSAGE recorder controls. In German BYE the workshop accepted “Hallo”,
stepped, changed the repeat count, ran, undid the change and printed the
message three times in the finale. All four runs returned to the prompt.

### Adapting the larger activities

MODE 4 provides 320 × 256 pixels, two colours and 40 text columns.
MODE 5 provides 160 × 256 pixels, four colours and 20 columns. Both fit
the same 10 KiB reservation. ISLAND, PATTERNS, SKETCH and TURTLE can
therefore switch to a 40-column page with VDU 22 without moving BASIC's heap.

- **PIANO** keeps the 96-note score and both layouts. An append updates
  the visible staff and the active key. A and S took 53 and 43 frames in
  English. Scrolling and replacing notes can still take several seconds.
  The probe observes OSWORD 7, checking channel 17, volume −12, pitches
  53 and 61 and duration 4 twice in order, including replay.
- **PATTERNS** keeps all eight families. A drawing advances in groups
  so it can be interrupted. The stored and current designs can be swapped
  within the program. Colour choices use the Electron palette.
- **GOMOKU** keeps the 19 × 19 board, six exercises and three opponents.
  The position and move history use bytes. BASIC II assembles short 6502
  routines at startup for the 5 × 5 candidate search, directional scoring,
  immediate wins and translating rows to user-defined characters. They
  use the user zero-page range &70–&7D. The first tactics board takes
  89 frames. Moving the cursor takes 6–7 frames with XOR, down from
  453 with a full redraw. Searching complicated positions can still
  take several seconds. In the optional ROM tests, the ordered candidates,
  both scores and the winning cells match a separate JavaScript model
  on edge, fork and dense positions. The keyboard test also wins along
  A1–E1, undoes the win, follows a fork hint and gets the computer's block.
- **ISLAND** keeps 200 undo steps in three byte buffers. A 6502 routine
  mirrors nine quarter-wave tables and advances a 16-bit phase counter.
  The [projection tests](../test/electron-projection.test.mjs) compare the
  plotted points with a sine to within one vertical pixel. They also check
  how a current and a reef change the route search. Sky and wave animation
  are visibly stepped.
- **PLANETS** keeps the numerical orbit and occultation models. It looks
  up the next contact on the centisecond grid and draws each globe using
  a table of disc widths. The pixel test draws all three sizes on stripes
  and checks the rim, the hidden area and the undisturbed background.
  Pausing and changing speed each took fewer than 30 frames in that test.

The longer tests exposed an issue in the original CLOCK and BIORHYTHMS
ports. Returning from inside an unfinished FOR or REPEAT can leave the
loop active in BASIC II. Input validation now uses numbered branches.
The regression test exercises 25 blank responses in each program and
45 malformed dates in each language.

### Packing the larger listings

The [packing pass](../scripts/lib/electron-basic-ii-compact.mjs) joins
statements that can share one BASIC line, reduces single-statement
branches to an inline IF, then renumbers jump destinations. It preserves
the scope of IF and keeps branch targets at the beginning of lines.
The outputs remain editable in BASIC II. Use LIST to see the tokenized
keywords. The ASCII source omits many spaces to save RAM.

- **GREETER** stores four mood responses and three priority replies for
  each of eight visitors. Each response has a fixed slot for 34 ASCII
  characters and a carriage return. A byte holds each rule selector.
  The emulator test fills all eight names, eight greetings and 56 replies
  to their limits. It checks that the first matching rule wins all 36
  combinations, then revisits a name and removes its page.
- **RIVERGAME** stores each of the last 128 crossings in two bytes. One
  holds the four bank bits, the other records the passenger. The existing
  search still counts equally short routes, including for custom puzzles.
  The fox, hen and grain use 27 user-defined characters. Ordinary bank
  redraws in the English journey take 55–65 frames. The first hint takes
  203 frames including the redraw. The test exercises a 129th crossing,
  undo and the two shortest routes for puzzle 00155.
- **BUGZAP** keeps the 24-entry attempt log, three timing experiments and
  six-leg relay. The ROM test checks the Space sound request at pitch 176.
  The forecast skips collision calculations while the beam and target
  are safely separated. It still repeats BASIC II's floating point additions
  for each tick. An in-flight forecast reuses the endpoint only when the
  launch time and position match. Five trials in each language compared
  the predicted terminal tick, coordinates, result and score with the flight.
- **MARSLANDER** reads terrain coordinates from DATA and marks eligible
  pads with thicker lines. A byte identifies the reason for each failed
  approach in the twelve-flight history. The highest ridge is 440 units.
  The adapter checks the maximum slope and uses a clearance bound before
  interpolating both feet across a step. In the three-leg demonstration
  the deliveries earn 3,192, 2,838 and 753 points. The 6,783 total leaves
  the player's record unchanged. The flight log limits numeric precision
  while printing telemetry, so 65.2 units of fuel fit in the available
  columns. The [motion adapter](../scripts/lib/electron-basic-ii-motion.mjs)
  recalculates sine and cosine when the heading changes. It keeps the
  previous terrain drawing during clear flight high above the pads.
  The [combined session](ELECTRON-HISTORICAL.md) exposed a second-landing
  storage error after visiting both the lab and log. Dropping optional
  spaces recovered 312 bytes per language. Both editions now complete
  the three practice flights and show all three log entries in one run.

### Five activities that outgrew even MODE 6

The [unadapted program and array sizes](#measured-sizes) for these five
exceed 20,992 bytes. Each now fits with its working data. The optional
ROM tests also call procedures at the BASIC prompt after a normal exit
to check longer histories without adding test code to the resident listing.

- **KEYBOARD** uses 40 × 25 text cells in MODE 6. Brackets mark the next
  key and parentheses mark a miss. User-defined characters draw the
  28-day history. The full 582-integer score card lasts for one session.
  D advances the practice day and Ctrl-I returns to the menu. The coach
  selects four keys in one pass using the plan editor's spare space.
  The [ROM test](../test/electron-keyboard.test.mjs) types a literal Q
  in a personal phrase, checks a missed key's review weight and unlocks
  the next finger drill.
- **SKETCH** stores 512 marks in 3,072 bytes. Each six-byte record holds
  both endpoints, ink, tool, mirror setting and width. A 6502 routine
  fills a row or a connected area. If the 1,024-entry work list fills,
  the program offers undo. The [drawing tests](../test/electron-drawing.test.mjs)
  check mirrored fills, clipping, the difference between row and area
  fills, and the 512th mark.
- **DODGEMS** represents a road by four bits, one for each exit. The
  6502 search and the road glyphs read the same bits. The ROM test compares
  all 247 distances with an independent breadth-first search on each of
  four maps. The traffic lab computes 16 steps for each of three rivals.
  On the first board, L took 795 frames (15.9 seconds) in both languages.
  With those positions cached, stepping the trace and switching rivals
  each took 60–61 frames.
- **TURTLE** shares 512 four-byte strokes between the colour FREE page
  and the 30 × 20 GRID. Each page keeps a separate pose, last command and
  16 undo entries. A malformed command restores the old pose and stroke
  count. The tests switch pages, draw with a named recipe, reject a
  recursive recipe and undo at the buffer limit.
- **SOLVER** stores six wall bits per printable character for seven 15 × 9
  maps and four 30 × 20 choices. The editor and search run in one program.
  A 600-word queue also serves as scratch space for detecting robot loops.
  The last 128 actions use four bytes each. The [SOLVER tests](../test/electron-solver.test.mjs)
  compare shortest paths and all 24 direction rules on every map with
  independent JavaScript searches. They also check an unreachable exit.

### Measuring response time

At 50 Hz, 50 frames of the emulated display take one second. These samples
compare the earlier BASIC II ports at `fad6affc` with the current versions. Each total
sums the frame counts in `screens` from RUN through the request for Q,
including the initial draw. The keys are the same in both languages.

| Activity and keys | Earlier frames EN / DE | Current frames EN / DE |
| --- | ---: | ---: |
| ISLAND · 2 W K K Return S G L U Q | 1,227 / 1,239 | 904 / 909 |
| PLANETS · 2 J Q | 650 / 651 | 473 / 473 |
| BUGZAP · T 3 Space J J M Q | 952 / 952 | 554 / 555 |

ISLAND's extra tables cost ten frames at startup, from 121 to 131.
The first K in the wave lab then took 69 frames, down from 128. PLANETS
reached the next contact in 158 / 157 frames, down from 231. Opening
BUGZAP's timing lab fell from 315 frames to 119 / 118. Launching in
experiment 3 took 41 / 42 frames, down from 112. The predicted 360 ms
describes simulated time. Both BUGZAP and MARSLANDER advance in fixed
20 ms ticks, while a redraw can take several seconds.

For **MARSLANDER**, a separate English run measured the first delivery
in 45 batches of ten physics steps and one redraw. The median fell from
156 to 130 frames per batch and the peak from 307 to 175. Total time
fell from 8,308 to 6,093 frames, or 166.16 to 121.86 seconds. Both runs
finished that delivery with 3,192 points. The complete three-delivery ROM
test scored 6,783 in both languages.

To repeat this measurement with the same frame counter as the probe,
quit MARSLANDER with Q and issue `@%=0:PROCbt:an%=TRUE:cc%=TRUE` at the
prompt. Send the following line 45 times through `runPrompts`, replying
to GET each time. Record the frame count at each GET and exclude the
initial Q that left the program.

```basic
FOR N%=1 TO 10:PROCfg:NEXT:PROCai:A%=GET:PRINT INT(x);" ";INT(y);" ";e%;" ";aj%;" ";bu%
```

### Virtual cassette round trips

The gallery and CLI share a [tape writer](../overlay/scratch-gui/src/lib/bw-basic/uef.js).
The probe packages the ROM-tokenized bytes as a single-file uncompressed
UEF image. The uppercase
activity name is the same in both languages. The on-disk name selects the
edition. A dummy byte, carrier tones and numbered blocks of up to 256 bytes
feed the emulated tape device. Each block carries separate header and data
CRCs. The images contain no ROM data or saved machine state.

With `--tape`, a second Electron boots with each image mounted. Its OS loads
the file with `LOAD""` in MODE 6 using ElkJS accelerated tape timing.
The probe runs the same inputs again. All 36 loaded programs matched their
first run byte for byte from PAGE to TOP, including the end marker. All
localized checks passed on both runs, and sound command sequences matched.
The table reports the first run. The `tape` entry in each JSON record gives
the second run's free gap, file size, block count and number of key reads.

In ISLAND the clock sometimes stepped backward just after a tape load.
Adding a complete 32-bit timer cycle made the following MOD overflow.
ISLAND and PLANETS now calculate frame intervals using the low 16 bits
of the centisecond counter. A backwards sample is ignored, keeping the
last valid tick. This assumes successive frames are under 327 seconds
apart. PIANO's scripted playback leaves enough idle polls for the last
note to finish before the ear exercise begins.

### INTRO and sequential tours

The [bilingual INTRO](../examples/electron-cassette/) fits in MODE 1.
Each language starts with a 6,115-byte menu. The menu switches to MODE 6
before CHAIN so programs larger than 8,704 bytes can load. A tour has
37 files, starting with INTRO and alternating activities and fresh copies
of INTRO. Each of the 18 activities returns through the next copy. A
two-file visitor tape supports the same return after a manual tape swap.

The [catalogue](../scripts/lib/electron-basic-ii-intro.mjs) retains the
numbers used in Brickwright. Only activities with both languages appear.
A file name begins with E or D and uses at most nine more letters. This
keeps both languages distinguishable within the ten-character tape limit.
Standalone listings keep their original exit to the BASIC prompt. In the
visitor editions, line 3 marks a visit and chains back only when Z% carries
the launcher marker. R% stores the language, S% the visit mask, T% the
tour position and U% the selected row. The CLOCK visitor uses K% for
seconds because OSBYTE 4 uses X% when restoring cursor editing.

In ElkJS, TIME after a tape load sometimes alternated between full and
truncated readings. For example 2,195 and 2,198 centiseconds were followed
by 151. Treating each drop as a full counter rollover added over two hours.
CLOCK now samples several ticks, rejects short backward jumps and keeps
the signed rollover path. The tape-swap test sets 14:23 in English, changes
language, plays German PIANO and revisits German CLOCK without setting it
again. It checks a positive advance under five minutes and two distinct
visits, followed by clearing the session at the prompt.

The [tour replay](../scripts/probe-electron-cassette.mjs) uses a single
machine per language, without tape swaps or memory injection between
programs. It compares every loaded program with the ROM-tokenized bytes,
checks the activity responses, reads the next card and verifies the final
visit count. Each uninterrupted replay took 223 single-key reads plus
one line input each in BIORHYTHMS and CLOCK. BYE reported 17 of 17
activities before the final return to INTRO showed 18 of 18.

| Tour | UEF bytes | Files loaded | Smallest gap at a key | Where observed |
| --- | ---: | ---: | ---: | --- |
| English | 387,718 | 37 | 639 bytes | First INTRO |
| German | 388,770 | 37 | 606 bytes | First INTRO |

The measurements use ElkJS accelerated tape speed and do not predict
physical cassette timing.

### Limits of the measurements

The [port probe](../scripts/probe-electron-basic-ii.mjs) supplies input at
OSWORD 0, OSRDCH and OSBYTE 129. It checks the localized output, populated
video RAM, the gap at each character read, the expected HIMEM and a clean
return to BASIC. It also checks that MOS cursor editing is restored.
The execution report includes signed OSWORD 7 parameters for sound.
Physical keyboard timing, cassette loading, audio fidelity, pixel accuracy
and worst-case free space over arbitrary sessions remain unverified.
The slim input survey below measures the original unadapted listings.

## Workspace measured at the BASIC prompt

| Mode | PAGE | HIMEM | Screen reservation | Available to BASIC |
| --- | ---: | ---: | ---: | ---: |
| 1 | 3,584 | 12,288 | 20,480 | 8,704 |
| 4 | 3,584 | 22,528 | 10,240 | 18,944 |
| 5 | 3,584 | 22,528 | 10,240 | 18,944 |
| 6 | 3,584 | 24,576 | 8,192 | 20,992 |

All sizes and addresses are decimal bytes. The first 3,584 bytes below PAGE
are reserved by this system configuration. BASIC must fit its program, heap
and descending BASIC stack between PAGE and HIMEM. A filing system that
raises PAGE further reduces that space. MODE 6 provides the largest entry
buffer here. It is a text mode. The modern MODE 9 listings would need new
display choices on this machine.

## Measured sizes

The EN and DE columns include the four-byte record prefix, one space after
each line number and a single end marker for the whole program. The ROM
tokenized every line. It will also store text it cannot execute.

The last column subtracts the larger program and all array allocations from
18,944 bytes, a possible MODE 4 or 5 budget. A negative result rules out
keeping that program and those arrays together. A positive result still
has to cover scalar variables, strings, procedure data, stack and any
extra compatibility code. The scalar and stack experiments are separate
samples and are **excluded** from this column.

| Activity | Modern mode | EN | DE | Arrays | Scalars | Stack sample | MODE 4/5 left |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| INTRO | 1 | 14,984 | 14,990 | 420 | 358 | 53 | 3,534 |
| KEYBOARD | 1 | 22,579 | 22,694 | 2,705 | 1,051 | 80 | -6,455 |
| SKETCH | 9 | 10,031 | 10,035 | 16,394 | 523 | 8 | -7,485 |
| PIANO | 1 | 12,236 | 12,276 | 1,100 | 633 | 8 | 5,568 |
| DODGEMS | 1 | 17,306 | 17,364 | 8,078 | 977 | 40 | -6,498 |
| BIORHYTHMS | 1 | 6,893 | 6,928 | 0 | 502 | 40 | 12,016 |
| CLOCK | 1 | 6,245 | 6,286 | 0 | 513 | 40 | 12,658 |
| GOMOKU | 1 | 13,034 | 13,042 | 4,470 | 706 | 32 | 1,432 |
| MESSAGE | 1 | 3,975 | 4,019 | 0 | 136 | 16 | 14,925 |
| PATTERNS | 9 | 9,682 | 9,720 | 0 | 702 | 16 | 9,224 |
| MARSLANDER | 1 | 17,239 | 17,298 | 1,163 | 1,133 | 64 | 483 |
| BUGZAP | 1 | 16,791 | 16,867 | 1,273 | 1,181 | 64 | 804 |
| ISLAND | 9 | 12,450 | 12,483 | 3,258 | 758 | 41 | 3,203 |
| PLANETS | 9 | 9,019 | 9,018 | 406 | 695 | 41 | 9,519 |
| BYE | 1 | 4,241 | 4,272 | 0 | 196 | 24 | 14,672 |
| GREETER | 1 | 16,130 | 16,284 | 918 | 395 | 8 | 1,742 |
| RIVERGAME | 1 | 16,174 | 16,278 | 1,471 | 563 | 8 | 1,195 |
| TURTLE | 1 | 17,818 | 17,913 | 39,529 | 1,158 | 8 | -38,498 |
| SOLVER | 1 | 22,504 | 22,602 | 10,913 | 1,181 | 8 | -14,571 |

- **14 of 19** activities in both languages leave some room after the program
  and arrays in MODE 4/5. MARSLANDER and BUGZAP each have less space left
  than their scalar sample alone. A practical port needs more savings.
- Even MODE 6 cannot hold the program and all arrays together for KEYBOARD,
  SKETCH, DODGEMS, TURTLE or SOLVER. TURTLE's arrays alone exceed 32 KiB.
- The slim SOLVER allocates 10,913 bytes for its arrays. The
  [working port](#five-activities-that-outgrew-even-mode-6) reduces
  the search workspace and packs undo records to keep the editor
  and solver together.

## What actually happened on RUN

1. From MODE 6, 34 listings entered completely. KEYBOARD produced
   `LINE space` at lines 996 (EN) and 993 (DE). SOLVER failed at 966
   and 961. For these four, the probe measured the prefix and the remainder
   separately with `NEW`, counting the two-byte terminator once.
2. Both INTRO editions reported `No such variable at line 148` on the
   whole-array assignment to `s%()`. At the prompt the heap above LOMEM
   occupied 3,061 bytes (EN) and 3,127 bytes (DE). These values already
   reflect some strings and other allocations.
3. The other 32 complete listings reported `Bad MODE at line 6` inside
   `PROCmain`. This diagnosis alone cannot distinguish all causes of
   a failed mode change.
4. In each of the eight editions small enough for MODE 1, changing line 2
   to `MODE 1:PROCmain` and line 6 to `REM` advanced execution to
   `Syntax error at line 7`. CLOCK and BIORHYTHMS use four-argument
   RGB `COLOUR` there. MESSAGE and BYE use `OFF`. The four ports above
   implement those changes and address later language differences.

## How the measurements work

- **Arrays** are measured by issuing each slim `DIM` independently after
  `CLEAR` and summing the changes in the next-free pointer. This includes
  names, dimensions and string descriptors. No array string data is filled.
  The source-only `payload` count uses inclusive extents and four bytes per
  integer or empty string descriptor and five per real.
- **Scalars** are measured by initializing every distinct lowercase scalar
  name found in the slim code once in an otherwise empty workspace. Numbers
  start at zero, strings at empty. Resident uppercase registers, array
  references and procedure names are excluded. A real path may use fewer
  names or allocate additional storage.
- **Stack sample** is the greatest observed HIMEM minus the BASIC stack
  pointer at character output in a small program containing the listing's
  actual `PROCmain` and `LOCAL` header followed by `PRINT "HERE"` and
  `ENDPROC`. It measures one entry frame. Nested calls, expression
  evaluation and deeper paths remain unmeasured. The heap at an error
  prompt is also separate from a peak heap.
- The probe checks the pinned ROM's zero-page words for TOP, LOMEM and
  HIMEM against BASIC's own printed values. It checks the heap pointer
  against `DIM A% -1`. It intercepts the OSWORD line editor to feed ASCII
  commands and samples WRCHV to capture results. During numbered line
  insertion it can advance the CPU without redrawing every frame.
  The BASIC ROM handles tokenization, line insertion and execution.
  This is a memory test, with no keyboard timing or physical tape claims.

## Reproduction

The first block needs no emulator. Run it from the repository root.
Choose fresh directories for every `--out` option.

```sh
node --test test/electron-memory.test.mjs test/electron-gomoku.test.mjs test/electron-cassette.test.mjs \
  test/electron-drawing.test.mjs test/electron-keyboard.test.mjs test/electron-projection.test.mjs test/electron-solver.test.mjs test/electron-projects.test.mjs
node scripts/probe-electron-memory.mjs
node scripts/probe-electron-basic-ii.mjs --out basic-ii-source
```

For the remaining commands supply a
local [ElkJS checkout at the measured revision](https://github.com/dmcoles/elkjs/tree/ff123355407f79a91f808e31222dcca5d51ea87f)
with matching OS and BASIC II images. The [probe](../scripts/probe-electron-memory.mjs)
checks the sources and both ROM hashes before starting. No emulator code
or ROM images are shipped with the probe.

```sh
export ELKJS=/path/to/elkjs
node scripts/probe-electron-memory.mjs --elkjs "$ELKJS" > memory.json
node scripts/probe-electron-basic-ii.mjs --elkjs "$ELKJS" --tape --out basic-ii-checked > execution.json
node scripts/probe-electron-cassette.mjs --elkjs "$ELKJS" --out menu > tours.json
node scripts/probe-electron-projects.mjs --elkjs "$ELKJS" --out projects > projects.json
node --test test/electron-memory.test.mjs test/electron-gomoku.test.mjs test/electron-cassette.test.mjs \
  test/electron-drawing.test.mjs test/electron-keyboard.test.mjs test/electron-projection.test.mjs test/electron-solver.test.mjs test/electron-projects.test.mjs
```

The original sweep used a standalone V8 host. The Node 24.22.3 command
above subsequently reproduced the complete 38-edition sweep from
Brickwright revision `6137cd30` with the pinned emulator and ROMs.
