# Electron Starter on the open CPC 6128

The offline trial runs INTRO and all 18 activities in English and German.
It needs the open firmware and BBC-compatible VDU and SOUND services from
[the pinned CPC integration](https://github.com/CrispStrobe/brickwright/commit/79c5e0dce6084e05d259682ab23596a24560ccd4).
The [earlier profile](ELECTRON-PROFILES.md#cpc-measurements) is still the
one shipped on this branch. The trial leaves the shared gallery unchanged.

## Play the offline page

Open `CrispBASIC-CPC.html` locally. The page starts in English at 10×
with sound off. **Start DE** starts a fresh German session. Click the
display or use the on-screen keys. Press **Space**, **3**, then **Enter**
to open PIANO. Select **1× · Sound** and press **A** for C4. Switch back
to **10× · Muted** for faster redraws. **Q** returns to INTRO.
**L**, then **Enter** in the menu switches languages and retains the visit.
Restarting or stopping clears the session. Expand **BASIC source** to read
the current file. There is no external storage or learner file transfer.

Chromium completed this PIANO visit offline, produced a non-silent Web Audio
buffer, returned to INTRO and started German INTRO. The page fit a 365 px
viewport and stopped cleanly. A separate firmware check used two Down
arrows to select PIANO and checked the visit mark after the language change.

## Why the larger activities fit

The [converter](../scripts/lib/electron-cpc.mjs) adapts the slim listings
and uses BBCZ80 program records. A small BOOT program assembles three
Z80 routines at `&AF00` before it chains the selected activity. Each
transfer maps 6128 expansion bank 4 into `&4000–&7FFF`, copies or clears
words and restores the normal map before returning to BASIC. This leaves
the 26,752 bytes from PAGE `&4300` to HIMEM `&AB80` for program records,
ordinary variables, temporary strings and stack. Only use that BOOT
program with the specified ROM layout.

| Activity | Extra 32-bit words | Contents |
| --- | ---: | --- |
| SKETCH | 4,096 | 512 marks with eight fields each |
| TURTLE | 3,275 | Both 512-segment pages and working arrays |
| SOLVER | 2,443 | Board data, moves and search workspace |
| DODGEMS | 774 | Search queues and distance arrays |

A firmware test writes signed values to both ends of the bank, clears
the middle and reads all three positions back. The menu uses CHAIN and
static registers. CPC cursor codes are translated at GET$ and INKEY$.
The display adapter fits INTRO to 25 rows, maps colours to four inks
and places graphics text on the nearest text cell. The SOUND OFF
replacement flushes the three channels with silent notes.

## Local firmware observations · 11 December 2026

All 38 editions booted, responded to [one scripted action](../scripts/probe-electron-profiles.mjs)
in the selected language, changed screen RAM, quit and answered
`PRINT 6*7` with 42 at the BASIC prompt. Both INTRO and both PIANO
runs also produced non-silent AY output. The table gives English / German
pairs. The last column is the smallest observed distance in bytes from
the interpreter's FREE pointer to SP at OSWRCH calls and emulation slice
boundaries. A deeper call between samples could leave less space.

| Program | Input before quitting | Tokenized bytes | Smallest sampled free gap |
| --- | --- | ---: | ---: |
| INTRO | Space | 15,931 / 15,939 | 7,518 / 7,432 |
| KEYBOARD | 9 | 21,962 / 22,077 | 539 / 448 |
| SKETCH | Enter | 10,407 / 10,411 | 15,145 / 15,136 |
| PIANO | A | 12,356 / 12,396 | 11,932 / 11,916 |
| DODGEMS | J | 17,697 / 17,755 | 2,047 / 1,989 |
| BIORHYTHMS | Enter | 7,397 / 7,432 | 18,256 / 18,215 |
| CLOCK | Enter | 6,541 / 6,582 | 19,428 / 19,383 |
| GOMOKU | T | 13,847 / 13,855 | 3,700 / 3,698 |
| MESSAGE | Space | 4,243 / 4,287 | 22,046 / 21,989 |
| PATTERNS | 1 2 S | 9,451 / 9,489 | 16,056 / 16,020 |
| MARSLANDER | M | 17,423 / 17,482 | 6,226 / 6,201 |
| BUGZAP | T | 17,027 / 17,103 | 6,256 / 6,196 |
| ISLAND | 2 | 13,056 / 13,089 | 6,187 / 6,150 |
| PLANETS | 2 | 9,730 / 9,729 | 11,915 / 11,919 |
| BYE | N | 4,384 / 4,412 | 21,981 / 21,953 |
| GREETER | Alex Enter | 16,233 / 16,387 | 8,498 / 8,339 |
| RIVERGAME | C | 16,229 / 16,333 | 8,034 / 7,935 |
| TURTLE | F 3 Enter | 17,904 / 18,003 | 2,412 / 2,286 |
| SOLVER | 8 | 22,998 / 23,092 | 1,281 / 1,187 |

KEYBOARD has the tightest measured gap. SOLVER's Weirs run took over
10,000 emulation slices including boot and exit. Large redraws benefit
from the faster setting. These checks cannot establish that every label
fits, every ink is distinct or every sound is correctly timed. Before
gallery admission, integrate the compatible runtime, review both languages
on every screen, test full drawings and long sessions, and replay both
complete tours. No physical CPC has been tested.

## Reproduce

From the Brickwright checkout with Node 22 or later, fetch the exact runtime
into a separate directory. The [loader](../scripts/lib/electron-cpc-runtime.mjs)
checks the manifests, JavaScript, WebAssembly and four ROM files by SHA-256.

```sh
npm ci --ignore-scripts --no-audit --no-fund
rev=79c5e0dce6084e05d259682ab23596a24560ccd4
git fetch origin "$rev"
export CPC_RUNTIME_ROOT="$(mktemp -d)"
git archive "$rev" overlay/scratch-gui/static/chips overlay/scratch-gui/static/cpc-open \
  overlay/scratch-gui/src/lib/retro-chips.js | tar -x -C "$CPC_RUNTIME_ROOT"
node --test test/electron-cpc.test.mjs
node scripts/probe-electron-cpc.mjs > cpc-results.jsonl
node scripts/package-electron-cpc.mjs --out CrispBASIC-CPC.html
./node_modules/.bin/playwright install chromium
node scripts/lib/electron-cpc-page.check.mjs CrispBASIC-CPC.html
```

Use `--activity solver --language de` on the probe to repeat one edition.
The JSON lines include the response, screen digest, measured gap, peak
heap end, number of emulation slices and largest within-buffer audio span.
The HTML embeds the open firmware, program records, sources and credits.
