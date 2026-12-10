# Electron Starter in a 32 KiB Acorn Electron

**None of the 38 numbered slim editions starts unchanged in BASIC II.**
The four best MODE 1 port candidates are MESSAGE, BYE, CLOCK and BIORHYTHMS.
Their English and German programs fit alongside a 20 KiB screen and use no
arrays. Their first two obstacles are reproducible language differences.

This experiment uses [Brickwright's ASCII listings](../scripts/probe-electron-profiles.mjs)
generated from CrispBASIC revision `986aa687`, including the packed SOLVER.
It boots a 32 KiB Electron in ElkJS with the stock Electron OS and BASIC II.
It uses no historical cassette. The results concern the project's own programs.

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
- Packed SOLVER still allocates 10,913 bytes for its arrays. A smaller
  search workspace, fewer retained snapshots and a split editor and
  solver are worth investigating before attempting a complete port.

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
   RGB `COLOUR` there. MESSAGE and BYE use `OFF`. The first port should
   move screen setup out of the procedure and implement compatible
   cursor and colour handling before assessing later syntax.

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

The first two commands need no emulator. For the last command supply a
local [ElkJS checkout at the measured revision](https://github.com/dmcoles/elkjs/tree/ff123355407f79a91f808e31222dcca5d51ea87f)
with matching OS and BASIC II images. The [probe](../scripts/probe-electron-memory.mjs)
checks the sources and both ROM hashes before starting. No emulator code
or ROM images are shipped with the probe.

```sh
node --test test/electron-memory.test.mjs
node scripts/probe-electron-memory.mjs
node scripts/probe-electron-memory.mjs --elkjs /path/to/elkjs > memory.json
```

The recorded sweep used a standalone V8 host with the same pinned emulator,
ROMs, line driver and measurement routines. The project sources were read
from Brickwright revision `dd89cd4d`. The final Node CLI wrapper remains
to be exercised end to end.
