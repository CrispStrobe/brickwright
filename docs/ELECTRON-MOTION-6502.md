# MARSLANDER and DODGEMS on the Electron 6502

The [standalone probe](../scripts/probe-electron-motion-6502.mjs) generates
four additional BASIC II listings and UEF tapes, in English and German.
Each runs in MODE 4 with 32 KiB. The [gallery](#gallery-choices) offers
both BASIC and 6502 editions. The [trial pack](#longer-sessions-and-tours)
uses the same visitor tapes, DODGEMS project and BIORHYTHMS plotter.

```sh
node --test test/electron-motion-6502.test.mjs
ELKJS=/path/to/elkjs node --test test/electron-motion-6502.test.mjs
node scripts/probe-electron-motion-6502.mjs --elkjs /path/to/elkjs --out motion-trial
```

Use the [pinned external checkout](ELECTRON-MEMORY.md#reproduction) and
a new output directory. The default tests run without firmware. The optional
probe enters the original, packed control and trial listings into the ROM,
then reloads the trial via the tape ROM. It checks the browser tokenizer
against the ROM bytes. Each run compares the VDU output, sampled MODE 4
display memory (10,240 bytes) and sound calls with the original. Timings
are emulator frames, excluding typing and tape loading. Each pair gives
English / German. Free space is sampled at key requests. A deeper call
can need more space.

## DODGEMS traffic lab

Use **L** on the street course, **V** to swap rivals, **J** to find a
turn, **F** for the first split and **L** to leave. Use **T I J N** to
change to the rings and enter a crossing. Open **L**, find the split on
step 12 with **F**, rehearse with **E** and quit with **Q**.

The [generator](../scripts/lib/electron-motion-6502.mjs) leaves movement,
routing, prediction and collision rules intact. For each sample the new
routine stores the four coordinates, computes the rival cell, counts
actual moves, tracks the minimum Manhattan distance and first crash,
and marks eligible turns. A second pass finds the first step where
the three paths diverge. Scratch bytes in `&70–&75` are shared with the
existing breadth-first search. State between calls uses `&76–&7F`.

| Edition | Street comparison | Ring comparison | Program bytes | Free bytes |
| --- | ---: | ---: | ---: | ---: |
| Gallery | 794 / 795 | 838 / 838 | 13,384 / 13,449 | 2,016 / 1,956 |
| Packed control | 793 / 794 | 835 / 835 | 13,053 / 13,118 | 2,347 / 2,287 |
| 6502 | 584 / 585 | 636 / 636 | 13,623 / 13,688 | 1,527 / 1,467 |
| 6502 from tape | 591 / 592 | 645 / 645 | 13,623 / 13,688 | 1,527 / 1,467 |

The two uncached comparisons saved 408 frames together against the
packed control, about 25%. Startup rose from 121 to 132 / 133 frames.
The ring test and a separate head-on collision compare all 51 trajectory
samples, rival cells and turn flags, plus move counts, minimum gaps,
first crashes and the first split. The gain applies to new predictions.
Swapping rivals can reuse existing results.

## MARSLANDER clearance

The 6502 reads the old and new centres directly from BASIC II's five-byte
real variables. An initial `CALL` to an RTS obtains their addresses from
the parameter table in page six. The routine accepts a step only when
both endpoints lie in one of two safe rectangles.

- All four landscapes have heights at most 440. For x in [32, 1024)
  and y in [512, 940) neither foot can hit terrain or a flight boundary.
- The courier pad spans x from 220 to 410 at height 170. For x in
  [256, 384) and y in [256, 512) both feet stay above the pad. The
  flag in `&70` disables this shortcut for each survey landscape.

The feet lie within 19 units of the centre and the interpolated centre
stays inside each rectangle. All other steps retain the BASIC proximity
test and detailed sweep. The assembler reads exponent and high mantissa
bytes. It leaves all floating-point arithmetic, tilt and scoring to BASIC.
Both packed editions shorten integer names and remove redundant spaces.

The probe uses the landing lab and then advances 45 batches of ten
physics steps with a redraw per batch. This avoids changing the simulation
input when a faster machine polls the keyboard sooner. It checks the
first delivery at (315, 186) for 3,192 points and compares four additional
physics cases covering thrust at an angle, wrapping, a ceiling crossing
and contact near a pad edge. The standalone clearance test also checks
coordinate boundaries and a map change.

The first key is **Q** to hand timing over to the probe. On exit the
running game can cross its five-centisecond redraw threshold. The check
compares the frame and VDU stream at the key request, the cursor restore
and the final message. It excludes that optional exit redraw. For the
following tests it turns the blinking cursor off and calls the lab and
physics routines directly. A separate German stress test enters the lab
with **M**, tries **Z Z Z R 2 Q**, completes all three automatic deliveries
for 6,783 points, switches to a survey and reopens the log in one session.

| Edition | First delivery, frames | Longest batch, frames | Program bytes | Free bytes |
| --- | ---: | ---: | ---: | ---: |
| Gallery | 5,980 / 5,986 | 170 / 171 | 15,710 / 15,772 | 780 / 732 |
| Packed control | 5,786 / 5,792 | 165 / 165 | 15,196 / 15,258 | 1,401 / 1,353 |
| 6502 | 5,278 / 5,285 | 166 / 166 | 15,764 / 15,826 | 724 / 676 |
| 6502 from tape | 5,345 / 5,353 | 167 / 168 | 15,764 / 15,826 | 724 / 676 |

The clearance routine saved 508 / 507 frames against the packed control,
about 8.8%. The longest batch took one frame more than the control.
The current gallery saves 312 bytes by removing optional spaces. Against
that baseline, the 6502 trial saved 702 / 701 frames (11.7%) and used
56 more bytes of workspace. Startup took 82 frames in both languages,
up from 78.

## Longer sessions and tours

The [generator](../scripts/probe-electron-6502-sessions.mjs) writes
English and German listings and tapes into a new directory. It uses
the same tokenizer and UEF writer as the browser. No firmware is needed
to build the media. For the replay tests, use the same local emulator
checkout as the standalone tests above.

```sh
node scripts/probe-electron-6502-sessions.mjs --out trial-tapes
node --test test/electron-6502-sessions.test.mjs
ELKJS=/path/to/elkjs node --test test/electron-6502-sessions.test.mjs
```

- Mount `tour.uef` or `de-tour.uef` at the beginning of the tape.
  In MODE 6 use `LOAD""`, then `RUN`. Press **G** and follow the cards.
  Each tape contains INTRO and 18 pairs of an activity followed by INTRO.
- For a single activity, mount the corresponding two-file tape from
  `visit/`. For the data tape commands, use `project/dodgems.uef` or
  `project/de-dodgems.uef` and [follow the save instructions](ELECTRON-PROJECTS.md).
  Keep the program tape separate from the BEST data tape.

INTRO stores the language, visit count, selected row, tour position,
clock and return marker in static integer slots. The flight trial borrows
`K% R% S% T% U% V% W% Z%` and the traffic trial uses `K%` for a label.
The visitors save these slots with `LOCAL` at the beginning of `PROCmain`.
On return BASIC restores them before the visitor updates the menu state.

The [session tests](../test/electron-6502-sessions.test.mjs) load each
changed visitor directly from UEF and compare the ordinary and accelerated
programs. They check the loaded bytes against each listing, then compare
hashes of the entire display memory and VDU output at each key, command
responses and sound requests. Values below give English / German bytes.
The last two columns show the smallest gap between the heap and stack
sampled during these longer comparisons.

| Visitor | Gallery bytes | Trial bytes | Gallery free | Trial free |
| --- | ---: | ---: | ---: | ---: |
| BIORHYTHMS | 7,247 / 7,282 | 6,995 / 7,030 | 444 / 389 | 589 / 534 |
| MARSLANDER | 15,774 / 15,836 | 15,853 / 15,915 | 579 / 525 | 507 / 453 |
| DODGEMS | 13,449 / 13,514 | 13,692 / 13,757 | 1,937 / 1,877 | 1,436 / 1,376 |

- [BIORHYTHMS](ELECTRON-WAVE-6502.md#date-correction-and-help) corrects
  an invalid leap day, opens help, follows the three periods, jumps to
  the end of the calendar and re-enters the first day of year 1.
- MARSLANDER opens the guide and landing lab, completes all three legs,
  browses older and newer log entries and switches to a survey. To keep
  comparable physics, this test uses fixed batches after **Q** and
  excludes the optional final redraw as in the standalone probe.
  A second check stays inside the running visitor with the saved INTRO
  registers still on the stack. The lab, three automatic deliveries
  and log review recorded 3,192, 2,838 and 753 points. The smallest
  sampled gaps were 372 / 321 bytes.
- DODGEMS combines the driving guide, a six-point junction, a rewind,
  two rival comparisons, ring practice and the return to campaign mode.

The first DODGEMS trial project ran out of room in the traffic lab
after completing eight boards in German. Applying the existing project
symbol packer after adding the cassette commands and assembler labels
reclaimed 459 program bytes in both languages. The final listings use
14,163 / 14,231 bytes. The regression clears eight boards, opens help
and the traffic lab on board nine, then saves the 1,120-point record.
German save and English reload left at least 847 and 1,150 bytes free
respectively at key requests.

For a shorter check, use **H H J U L V J F L T 4** on the street course,
then **! S**. After the confirmation, press Space and
**Q**. The 16-byte BEST file preserves speed 4, rings 0 and streets 6.
It round-tripped byte for byte from accelerated English to accelerated
German and back, then through the regular German project and back to
accelerated English. This cycle left at least 920 bytes free at key requests.

The trial tours are 387,786 / 388,885 bytes. Each completed all 37
loads and 223 key requests and showed 18/18 before quitting. The tests
also enter the six changed visitors into the ROM independently and compare
their complete two-file tapes against the browser writer. The ROM receives
the generated bytes through the simulated cassette.

## Gallery choices

Open **Code → BAS → Examples → Examples library → Acorn Electron**.
Expand an activity and choose a row marked **6502**, then EN or DE.
Each language offers three single programs, three visits, a DODGEMS
project tape and an INTRO tour. The [runner guide](ELECTRON-ROM-RUNNER.md#accelerated-visitors)
explains how to use the same selection in the editor and on cassette.

The ordinary choices keep their original programs and IDs. The evidence
for making an accelerated edition the default differs by activity.

| Activity | Decision | Evidence |
| --- | --- | --- |
| BIORHYTHMS | First candidate after both packaged tours run on the supported ROM pair | The [plotter](ELECTRON-WAVE-6502.md) saves 252 program bytes, frees 145 more bytes at key requests and shortens the first plot by 189 frames in each language. |
| DODGEMS | Keep the traffic lab optional | The gain of about 25% applies to uncached comparisons. The visitor gives up 501 free bytes at key requests. Keep the high-score exchange and board-nine lab regression in the promotion check. |
| MARSLANDER | Keep the clearance test optional | The first flight improves, while the longest batch remains one frame slower than the packed control. The German visitor left only 321 bytes at the tightest sampled point during the full delivery run. |

The [source generator](../scripts/package-electron-basic-ii.mjs) adds
14 SHA-256 pins to the existing 88. The two new tours share the original
INTRO source. The [gallery tests](../test/electron-basic-ii-gallery.test.mjs)
compare each accelerated tour with its complete trial tape, replace every
copy of INTRO after an edit and reject a damaged visitor. Physical timing
and real tape loading remain untested.
