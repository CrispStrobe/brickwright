# CPC layout and redraw checks

[The CPC adapter](../scripts/lib/electron-cpc.mjs) fits the shared EN and DE source to a 40-column, 25-row display. The original activities and the other machine profiles keep their own coordinates. See [the CPC guide](ELECTRON-CPC.md) for the firmware and playback instructions.

## Text and ink checks

The adapter groups fixed text locations by procedure and screen clear. It projects BBC row `y` to `floor(25*y/32)`, preserves existing positions when possible and leaves room for subsequent labels. The last physical row is reserved for displays that already use BBC row 31 with a suppressed newline. Functions that draw parts of a shared screen reserve additional rows for their neighbours. This keeps the SOLVER title and preset apart, and separates the two KEYBOARD statistics lines.

| Static check over 38 listings | Previous | Current |
| --- | ---: | ---: |
| Drawing groups with fixed text | 206 | 206 |
| Distinct row placements across those groups | 1,676 | 1,676 |
| Pairs of different BBC rows mapping to one CPC row within a group | 152 | 0 |
| Initial literal labels extending beyond column 39 | 2 | 0 |

The checks include fixed row arguments to ISLAND's text procedure and GOMOKU's side labels. Alternate branches can print at the same position. The counts measure potential collisions, including branches that may be mutually exclusive. A static check cannot prove that a variable-width string fits, a calculated coordinate is clear, or graphics stay behind the labels. A visual pass on the running firmware remains necessary.

INTRO's cassette list uses a loop, so the fixed-position count omits its
fourteen entries. A distinct check verifies physical rows 2–9 and 11–16,
with the two side headings on rows 1 and 10 and instructions below the list.

SKETCH retains all seven colour choices in the drawing history. Three foreground inks repeat across those choices. The eraser still selects paper. PATTERNS cycles foreground inks without selecting paper every fourth colour. PLANETS maps the selected planet and orbit inks to the same three foreground slots. Distinct source colours can share a displayed colour.

## KEYBOARD workspace

The CPC session starts with a new zero-filled 582-word workbook. The converter skips validation of imported history on this route because no file is imported. Revisit this step if CPC workbook transfer is added. Short unconditional statements now share numbered BASIC records.

| Program | Earlier BBCZ80 bytes | Current BBCZ80 bytes | Bytes freed |
| --- | ---: | ---: | ---: |
| KEYBOARD EN | 21,962 | 21,295 | 667 |
| KEYBOARD DE | 22,077 | 21,407 | 670 |
| SOLVER EN | 22,998 | 22,964 | 34 |
| SOLVER DE | 23,092 | 23,058 | 34 |

These sizes come from the pinned BBCBASIC.COM tokeniser. The free gap between heap and stack must be remeasured on the CPC during play. Both KEYBOARD editions accepted `9`, showed the matching progress page and quit with `Q` on the BBCZ80 console.

## SOLVER redraws

The board initializer writes the top and bottom bits in each column and sets both outer columns solid. The 30 × 20 board still uses 704 cells including its border. The editor clears all 704 state words in one bank operation when there is no walker history. The walker keeps the original mask loop to preserve its glyphs. The renderer reads packed state at most once per cell and skips that read entirely while editing an idle board.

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
node --test test/electron-cpc-layout.test.mjs test/electron-cpc.test.mjs
node scripts/probe-electron-cpc.mjs --activity keyboard
node scripts/probe-electron-cpc.mjs --activity solver
```

Review the sampled free gap, slice count and rendered screens alongside the fixed-row and record-size checks. When testing annotations, draw a glyph, start a search, switch back to the walker and check that the drawing survives.
