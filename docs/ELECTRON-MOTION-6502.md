# MARSLANDER and DODGEMS on the Electron 6502

The [standalone probe](../scripts/probe-electron-motion-6502.mjs) generates
four additional BASIC II listings and UEF tapes, in English and German.
Each runs in MODE 4 with 32 KiB. The gallery, project tapes and visits
still use the checked-in editions. Only the BASIC source and the program
tape are exported.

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
| Gallery | 5,988 / 5,999 | 171 / 171 | 16,022 / 16,084 | 468 / 420 |
| Packed control | 5,786 / 5,792 | 165 / 165 | 15,196 / 15,258 | 1,401 / 1,353 |
| 6502 | 5,278 / 5,285 | 166 / 166 | 15,764 / 15,826 | 724 / 676 |
| 6502 from tape | 5,345 / 5,353 | 167 / 168 | 15,764 / 15,826 | 724 / 676 |

The clearance routine saved 508 / 507 frames against the packed control,
about 8.8%. The longest batch took one frame more than the control.
Together with the shorter integer names and tighter spacing, it saved
about 11.9% against the current listings and increased the smallest
sampled free gap by 256 bytes. Startup took 82 frames in both languages,
up from 77 / 78.

## Before a gallery change

Measure full sessions that combine help, rewind or logging, practice and
campaign modes. Recheck the data cassette edition of DODGEMS and the two
visitor variants of each activity, then rerun both complete tours and
refresh the affected source pins. These measurements cover emulation
only. Real cassette loading and physical timing remain untested.
