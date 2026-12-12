# A 32 KiB Electron budget for KEYBOARD and SOLVER

## How much room is available?

In ElkJS we typed `PRINT PAGE,HIMEM,HIMEM-PAGE` after a mode change
at a clean BASIC II prompt. PAGE was 3,584 each time. The difference
must cover the program, variables, strings, data structures and stack.

| Mode | HIMEM | Bytes between PAGE and HIMEM |
| --- | ---: | ---: |
| 1 | 12,288 | 8,704 |
| 4 | 22,528 | 18,944 |
| 6 | 24,576 | 20,992 |

Both current lessons start in MODE 1. To estimate what can be saved without
cutting either language, [footprint.mjs](footprint.mjs) tokenizes each
modern listing three ways. The middle column strips indentation, blank
lines, trailing whitespace and ordinary remarks. The third column also
shortens long identifiers without changing strings.

| Program | Current BBCSDL bytes | Trimmed | Short names too | Integer array payload alone |
| --- | ---: | ---: | ---: | ---: |
| KEYBOARD | 36,092 | 34,094 | 27,275 | 2,680 |
| SOLVER | 34,330 | 32,771 | 25,212 | 57,952 |

Array bytes count inclusive integer dimensions at four bytes per entry.
No descriptors, strings or stack are included. Even the shortest of these
listings exceeds the entire MODE 6 budget. A language switch in every
lesson is still feasible if the lessons are split into smaller programs.

Run `node validation/electron-starter-followup-20261210/memory/footprint.mjs`
after building the native interpreter. The script also checks compiler
emission for the two reduced modern listings in each language and compares
a deterministic native run with the full listing. KEYBOARD produced 12,039
equal output bytes in English and 12,052 in German. SOLVER produced 85,905
and 86,064. These are sample paths through the settings and robot lab.
The experiment targets these specific BBCSDL sources only. Neither token
counts nor matching outputs imply compatibility with the older ROM.

The [later single-language SOLVER build](../../../examples/electron-starter/README.md)
used 34,518 bytes in one native sample, including 20,699 token bytes and
13,819 allocated above TOP. That sample already exceeds the stock Electron's
largest BASIC budget in the table by 13,526 bytes before counting peak
stack use. A reduced BASIC II port is needed before measuring peak memory
for this activity on the Electron.

## Two independent BASIC II experiments

[KEYBOARD](keyboard-probe.bas) allocates all three integer arrays at the
current dimensions. Select **1** or **2**, then type **X F J D K**. The
drill asks for a retry in the chosen language and reports four hits and
one miss. TOP and LOMEM were 4,137. This leaves 8,151 bytes to HIMEM before
counting arrays and runtime overhead. Next try separating practice from
the schedule and charts, retaining just the counters needed by each lesson.

[SOLVER](solver-probe.bas) first reports a blocked maze. Press **Space**
to open a gate. The shortest walk now takes **86** moves in both languages.
The two barriers require three vertical traversals of 19 rows plus 29
horizontal steps. TOP was 4,354. The 30 × 20 playable area has a border
and uses 704 bytes. Queueing every cell once takes at most 1,200 more
bytes using two bytes per address. Cells use 0 for unvisited, 255 for
walls and distance plus one for discovered cells. That encoding suits
this fixed example. A general editor needs longer paths, for example by
storing predecessor directions and tracing backwards. A complete port
would also need drawing, input, editing and the alternative search modes.

The two demonstrations ran in an emulated machine. Both use ASCII
transliterations for German on the stock character set. They are separate
from the modern releases. The normal repository audit includes both
files. It also records the modern WASM interpreter's limitation on byte
indirection in the SOLVER probe and the compiler diagnostics for memory
operations. The full modern SOLVER uses different storage and runs on WASM.

## Repeat the seven prompt trials

Use the [pinned emulator and media](../../electron-starter-workflows-20261210/README.md#repeat-the-historical-observations-separately).
The shared harness verifies the local tape image but these trials never
issue CHAIN. It enters the two listings through emulated keystrokes.
Both complete replays matched all eleven display digests.

```sh
dir=validation/electron-starter-followup-20261210/memory
out=$(mktemp -d)
node "$dir/probe.mjs" "$out/trials.json"
node validation/electron-starter-workflows-20261210/observe.cjs \
    /path/to/elkjs /path/to/Intro_E.uef "$out" "$out/trials.json"
cmp "$out/frames.json" "$dir/frames.json"
```

Physical keyboard timing, cassette loading and full hardware editions
remain open. No ROMs, tape data or emulator screens are distributed.
