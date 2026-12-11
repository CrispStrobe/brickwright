# CPC layout and redraw checks

[The CPC adapter](../scripts/lib/electron-cpc.mjs) fits the shared EN and DE source to a 40-column, 25-row display. The original activities and the other machine profiles keep their own coordinates. See [the CPC guide](ELECTRON-CPC.md) for the firmware and playback instructions.

## Text and ink checks

The adapter groups fixed text locations by procedure and screen clear. It projects BBC row `y` to `floor(25*y/32)`, preserves existing positions when possible and leaves room for subsequent labels. Text on the last physical row uses BBC row 31 with a suppressed newline. Functions that draw parts of a shared screen reserve additional rows for their neighbours. This keeps the SOLVER title and preset apart, and separates the two KEYBOARD statistics lines.

| Static check over 38 listings | Previous | Current |
| --- | ---: | ---: |
| Drawing groups with fixed text | 206 | 208 |
| Distinct row placements across those groups | 1,676 | 1,678 |
| Pairs of different BBC rows mapping to one CPC row within a group | 152 | 0 |
| Initial literal labels extending beyond column 39 | 2 | 0 |

The checks include fixed row arguments to ISLAND's text procedure and GOMOKU's side labels. The two extra groups come from updating the CLOCK time separately in English and German. The two additional placements come from the GOMOKU column headings, now at a fixed height in both languages. Alternate branches can print at the same position. The counts measure potential collisions, including branches that may be mutually exclusive.

INTRO's cassette list uses a loop, so the fixed-position count omits its
fourteen entries. A distinct check verifies physical rows 2–9 and 11–16,
with the two side headings on rows 1 and 10 and instructions below the list.

SKETCH retains all seven colour choices in the drawing history. Three foreground inks repeat across those choices. The eraser still selects paper. PATTERNS cycles foreground inks without selecting paper every fourth colour. PLANETS maps the selected planet and orbit inks to the same three foreground slots. Distinct source colours can share a displayed colour.

## Rendered action screens

The [firmware probe](../scripts/probe-electron-cpc.mjs) follows the localized
response through the next keyboard request. The pinned ROM passes through
`&AD00` with the MOS entry in HL. The harness records OSWRCH output there
alongside OSRDCH, OSLINE and OSBYTE 129 (INKEY). It waits for input **after**
the response and runs two more display scans before reading the RGBA buffer.
For ISLAND it checks both dusk and fixed mode. The German instructions
already contain “2 Abend” on the daylight screen.

The JSON field `redrawFrames` counts emulation slices from the first matching
output to the next input call. The old ten-slice delay sometimes captured
only the heading, the first few maze rows or a partly drawn planet.
An unchanged screen for several slices can also occur while BASIC calculates
the next point.

| Rendered activity | Correction checked in English and German |
| --- | --- |
| PIANO, CLOCK | The edit mode sits below the tempo and octave. The hand legend clears the dial. |
| GOMOKU | Letters sit between the cell summary and the board. Odd ranks from 1 to 19 use distinct rows. All 361 cells remain playable. |
| MARSLANDER | The landing lab places the pad heading on row 3 and reserves rows 4–7 for up to four pad results. |
| DODGEMS, BUGZAP | The road fits between six header and five footer lines. The launcher and its rail sit above the key legends. |
| SOLVER | The large maze no longer covers the search keys. They occupy the last row below the editor controls. |
| SKETCH, TURTLE | The drawing area, cursor and FREE paths fit between prompts. On GRID the 30 × 20 points fit above the column labels, position and goal. Only the displayed coordinates change. |
| PATTERNS, PLANETS | The fan edges and the overlap meter clear the lower control legends. |
| ISLAND | The selected time of day, sea state and controls remain visible against black in the dusk palette. |

Each indexed capture covers one scripted action in one language. We also
checked TURTLE's alternate page in both languages by entering `GRID` and
pressing Return. The bottom labels 1, 5, 10, 15, 20, 25 and 30 should sit
on a separate row above (1,1) and the goal (6,4). Text stamps snap to
the nearest available row, so adjacent vertical stamps can share one
text cell.

## Guided exercises, editing and feedback

The [teaching tests](../test/electron-cpc-teaching.test.mjs) use the same
firmware and keyboard matrix. Each step checks fresh output before the
next input request. The six journeys end at a BASIC prompt. They cover
another 16 screens in each language.

| Activity | Screens per language | What the exercise checks |
| --- | ---: | --- |
| INTRO | 5 | Help, the selected challenge, a cassette rehearsal, rejection of hour 24 and automatic motor control. The manual route sets 20:30:00 and reports a running clock. |
| KEYBOARD | 6 | Edit a custom exercise, correct case, distinguish a wrong key from the target, finish with 50% accuracy, then inspect finger and daily results. |
| PIANO | 5 | Read the help, delete and restore a note, switch layouts and play back C, a rest and D by ear. Ask for a hint, miss the rest and complete the phrase with two misses and one hint. |

All three CPC activities now name **Home** or **Pos1** on screen. The
browser uses Tab to change focus. KEYBOARD centres its five rows of
keycaps on physical text rows 10, 12, 14, 16 and 18. The target and
mistake labels use the same paper colour as their keycaps. The history
charts clear their captions and the finger bars follow the projected
text rows. In PIANO both staves and the note selection frames fit below
the edit label and above the keys. The ear exercise leaves a gap between
the progress bar and the miss count.

The tests check text, key handling and non-silent PIANO output. Inspect
the indexed images for visual separation. Other help, editor and game
states still need separate checks.

## Workspace during longer sessions

The CPC adapter packs short unconditional statements into shared records
and removes optional spaces from KEYBOARD outside quoted strings, CHAIN
and CASE headers. A new workbook has 582 zero-filled words. When a learner
is selected, the host validates the stored counters before restoring them.
The program keeps the practice date at least as recent as the latest entry.

| Program | Earlier BBCZ80 bytes | Current BBCZ80 bytes | Bytes freed |
| --- | ---: | ---: | ---: |
| KEYBOARD EN | 21,962 | 20,741 | 1,221 |
| KEYBOARD DE | 22,077 | 20,853 | 1,224 |
| SOLVER EN | 22,998 | 22,791 | 207 |
| SOLVER DE | 23,092 | 22,882 | 210 |

The [long sessions](../scripts/probe-electron-cpc-sessions.mjs) use the
standalone BOOT, the pinned open firmware and the keyboard matrix. Each
finished at a working BASIC prompt. Pairs are English / German.

| Activity | Checked through the last action | Emulation slices | Minimum sampled gap in bytes |
| --- | --- | ---: | ---: |
| KEYBOARD | Two custom lessons, 12 hits, one miss, daily and finger charts, goal changed and reopened | 12,264 / 12,295 | 921 / 739 |
| TURTLE | 576 attempted strokes on each 512-stroke page, full warnings, separate stamps and independent undo | 33,207 / 33,268 | 1,029 / 963 |
| SOLVER | Weirs, shortest route of 68, two painted steps, one search step, resume, undo one mark | 44,971 / 44,963 | 636 / 471 |

A separate [SKETCH test](../test/electron-cpc-work.test.mjs) restored
511 marks in both languages. It added a bold dot, checked the full-picture
warning on the next attempt and compared all 4,096 words with the expected
drawing. The brush for the last dot occupies the final word of bank 4.
Clearing the picture kept all 512 marks available for undo.

The gaps measure the distance from the heap to the stack at the sampled
points. Other inputs and deeper calls between samples can leave less room.
Repeat these sessions after changing the listings, especially German SOLVER.

## SOLVER redraws

The board initializer writes the top and bottom bits in each column and sets both outer columns solid. The 30 × 20 board still uses 704 cells including its border. The editor clears all 704 state words in one bank operation when there is no walker history. The walker keeps the original mask loop to preserve its glyphs. The renderer reads packed state at most once per cell and skips that read entirely while editing an idle board.

With the open CPC firmware, the time from the editor waiting for `8` to
the next input request on Weirs fell from 7,823 slices in each language
to 4,103 EN and 4,101 DE. That saves about 47.6% of the emulated slices
for this operation. The comparison bypassed only the `solver(result)`
transformation in the converter and kept record packing, checkpoint calls
and the same input tracking. These counts do not measure physical hardware.

### Earlier console comparison

A controlled English `8`, `Q` comparison reached the Weirs preset and the final prompt with the old and new listings. The diagnostic used the pinned bw-board BBCZ80 CP/M runner and the bundled BBCBASIC.COM. It intercepted calls to the BOOT entry points at `&AF00`, `&AF10` and `&AF40` to read, write or clear a separate 16 KiB byte array. The runner supplied one key at a time on input exhaustion. The measurements include entering the numbered program.

| Console metric | Earlier | Current |
| --- | ---: | ---: |
| Bank calls | 5,080 | 3 |
| Runner steps | 105,822,961 | 77,390,058 |
| Program output bytes | 23,324 | 23,324 |

The German edition also reached Wehre, made three bank calls and returned to the prompt. The console excludes CPC firmware, graphics rasterization and the time spent inside the Z80 bank routines. Use actual CPC emulation slices for playback timing. Compare the same preset, language, keys and runtime revision when repeating the measurement.

## Repeat the checks

After preparing the runtime described in the [CPC guide](ELECTRON-CPC.md), run the following commands from the repository root.

```sh
CPC_TEACHING_DIR=/tmp/cpc-teaching node --test test/electron-cpc*.test.mjs
node scripts/probe-electron-cpc.mjs --screens /tmp/cpc-screens > /tmp/cpc-results.jsonl
node scripts/probe-electron-cpc-sessions.mjs
```

Review the sampled free gap, slice count and rendered screens alongside the fixed-row and record-size checks. When testing annotations, draw a glyph, start a search, switch back to the walker and check that the drawing survives.

## CLOCK and the midnight exercise

Open CLOCK and set the three fields to **23**, **59** and **45**. Press
Enter after each value. Use the combined view (3). Watch for **00:00:01**,
**00:00:11** and **00:00:21**. These are the three times recorded in
the [English cassette study](ELECTRON-HISTORICAL.md#six-additional-controls).

Both CPC editions originally showed 23:59:53, 00:00:01, 00:00:09,
00:00:17 and 00:00:25 after the initial display. Recomputing the dial,
including the 60 ticks, took about eight emulated seconds on each update.
[The CPC adapter](../scripts/lib/electron-cpc-clock.mjs) now draws the dial
once. It stores a copy without hands or time digits in the 16 KiB of bank 4.
A short Z80 routine in the BOOT scratch area restores the display a chunk
at a time. Each chunk returns to the normal memory map before enabling
interrupts. The BASIC program keeps the time, calculates the angles and
draws the hands. The lab and large-digit view use their own redraws.

[The firmware test](../test/electron-cpc-clock.test.mjs) observed every
second from 23:59:55 through 00:00:21 in both languages. At 00:00:11 all
16,384 display bytes matched a new session drawing that time from scratch.
The test switches to digits, hands and the lab, comes back, resets to noon
and quits to BASIC. The first full dial and resets still take about eight
emulated seconds. These observations cover the open 6128 firmware.
