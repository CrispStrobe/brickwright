# Electron Starter on the open CPC 6128

## Play in Brickwright

In **Code → BAS → Examples**, open **Examples library**, choose **All machines**
and search for `electron cpc`. Expand an activity and choose **EN** or
**DE** on the **CPC 6128** row. With **CrispBASIC CPC (open ROMs)** selected,
the compact gallery already shows the matching listings.

Edit the numbered ASCII source and press **Run**. Click the Controller screen
to play. Clear **10× · muted** for normal timing and sound. Press **Stop** to
end the session. The SB3 project keeps the edition ID and edited text. CPC
memory, the program disk and learner progress stay out of the project.

To try the menu, choose **INTRO**. Press **G**, then **Space** to open the
first of 14 cassette cards. **Space** starts the activity. Quit each activity
with **Q** and add **Enter** at a line prompt. After the last return, type
**B** and press **Enter** for the four book activities. From the menu, **L**
and **Enter** switch languages. The session remembers visits. The CPC editions
of INTRO, KEYBOARD and PIANO show **Home** (**Pos1**) wherever the
Electron uses Tab. Tab moves keyboard focus in the browser.
In PIANO, Studio uses **A** for middle C and the wide Electron layout
uses **C**. The guided visit opens the wide layout.

### Try a lesson

- In **INTRO**, press **Space**, type **H** and press **Enter** for help.
  Press **Space**, then **Home** to see the selected challenge. Press
  **X** to return. Type **G**, press **Enter**, then **H** for a cassette
  exercise. Select manual control with **1**, stop the tape with **S**,
  then press **Q** and **T** to set the clock. Try **24** to see the
  correction, then enter **20**, **30** and **0**, each followed by **Enter**.
  Press **M**, **H**, **2** to try automatic control.
- In **KEYBOARD**, press **0**, type `ac`, press **Backspace**, then type
  `b` and press **Enter**. Try **A** instead of **a** to see the case
  reminder. Type **x** to compare the yellow mistake with the cyan target.
  Finish with `ab`. **Home**, **9**, **F**, **H** shows the progress,
  finger scores and history for the two hits and two misses.
- In standalone **PIANO**, press **?** for help and **Space** to return.
  Play **A**, **Space**, **S** in Studio to record C, a rest and D.
  Select the last note with **Left**, delete it with **Backspace** and
  undo with **5**. Press **1** to select the beginning, **Home** for
  the Electron layout and **3** to hear the full phrase. Try **V** first
  and use **Backspace** for a hint. **C**, **Space**, **V** plays the
  same phrase on this layout.

### Continue a learner project

Choose a standalone **PIANO**, **SKETCH**, **SOLVER**, **PATTERNS**,
**TURTLE**, **KEYBOARD** or **DODGEMS** listing. Select a learner and
press **Run**. Quit the activity, wait for the BASIC prompt and press
**Stop**. Keep the same learner to continue in Z80, compact Wasm or
a supported simulated PicoBB edition. Use [Transfer work…](ELECTRON-TRANSFER.md)
for a JSON backup or a data UEF to use with a BASIC II project tape.

Only the original verified standalone source can use the selected slot.
Edited programs, visits from INTRO, ordinary typed BASIC and the offline
page run independently. Pressing Escape or returning to direct BASIC
closes the connection for that run. Use Stop and Run to reconnect.

The [firmware transfer tests](../test/electron-cpc-work.test.mjs) start
all seven English activities in learner 2, export each project to UEF,
preview and import into a separate learner 3, edit in German and export
again. They check both notes, the original SKETCH coordinates, both maze
walls, the bookmarked design, the other TURTLE page, the KEYBOARD totals
and the DODGEMS record. The source learner remains unchanged.
The tests then edit the seven tapes in the English Z80 and German compact Wasm interpreters in both orders.
Each handoff goes through a fresh book and must reproduce the tape byte
for byte before the next edit. Those tests supply scripted display callbacks.
The browser test also decodes the downloaded PIANO tape before and
after an actual CPC → Z80 → CPC visit.

Selecting one row reads its verified source. Running INTRO loads the other
37 sources into a read-only session disk so both languages work without
further network reads. Standalone listings get just BOOT and their own
program. BBCBASIC.COM tokenises the edited text again on Run. The disk
caches companion records at first use. Its CHAIN names come from the
[generated catalogue](../overlay/scratch-gui/src/lib/bw-basic/electron-cpc-catalog.js).
An edited INTRO remains in its original slot for the entire session.

The gallery and offline page use the [same pinned runtime](../services/electron-cpc/README.md)
from [the CPC integration](https://github.com/CrispStrobe/brickwright/commit/79c5e0dce6084e05d259682ab23596a24560ccd4).
The [general-purpose profile](ELECTRON-PROFILES.md#cpc-measurements)
retains the earlier firmware for ordinary typed programs. Opening the raw
listing outside its gallery edition loses BOOT and the companion disk.

## Play the offline page

Open `CrispBASIC-CPC.html` locally. The page starts in English at 10×
with sound off. **Start DE** starts a fresh German session. Click the
display or use the on-screen keys. Press **Space**, **3**, then **Enter**
to open PIANO. Select **1× · Sound** and press **A** for C4. Switch back
to **10× · Muted** for faster redraws. **Q** returns to INTRO.
**L**, then **Enter** in the menu switches languages and retains the visit.
Restarting or stopping clears the session. Expand **BASIC source** to read
the current file. There is no external storage or learner file transfer.

A local Chromium run completed this visit offline, produced a non-silent Web Audio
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
| CLOCK | 4,096 | [Dial without hands or time digits](ELECTRON-CPC-LAYOUT.md#clock-and-the-midnight-exercise) |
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

The verified standalone BOOT adds a fourth entry at `&AF60`. It waits
for the host to service a typed BBCZ80 CALL between emulation slices.
The [adapter](../overlay/scratch-gui/src/lib/bw-basic/electron-cpc-work.js)
uses the shared record definitions and maps the banked arrays to their
logical order, including both TURTLE pages. All other BOOT programs
install a single RET there. No memory snapshot enters the learner record.

The hosted Chromium 151 run rejected a resizable Wasm heap view passed to
`copyToChannel`. The page now copies samples into the channel's own array.
The browser check still requires non-silent PIANO output and a return to
INTRO, with no remote requests.

## Local firmware results · 11 December 2026

All 38 editions booted, responded to [one scripted action](../scripts/probe-electron-cpc.mjs)
in the selected language, changed screen RAM, quit and answered
`PRINT 6*7` with 42 at the BASIC prompt. Both INTRO and both PIANO
runs also produced non-silent AY output. The table gives English / German
pairs. The last column is the smallest observed distance in bytes from
the interpreter's FREE pointer to SP at OSWRCH calls and emulation slice
boundaries. A deeper call between samples could leave less space.

| Program | Input before quitting | Tokenized bytes | Smallest sampled free gap |
| --- | --- | ---: | ---: |
| INTRO | Space | 15,978 / 15,986 | 7,459 / 7,393 |
| KEYBOARD | 9 | 20,741 / 20,853 | 1,788 / 1,684 |
| SKETCH | Enter | 10,802 / 10,806 | 14,702 / 14,691 |
| PIANO | A | 12,508 / 12,549 | 11,766 / 11,746 |
| DODGEMS | J | 17,826 / 17,884 | 1,889 / 1,831 |
| BIORHYTHMS | Enter | 7,397 / 7,432 | 18,266 / 18,221 |
| CLOCK | Enter | 7,052 / 7,093 | 18,834 / 18,792 |
| GOMOKU | T | 13,857 / 13,865 | 3,692 / 3,682 |
| MESSAGE | Space | 4,243 / 4,287 | 22,025 / 21,995 |
| PATTERNS | 1 2 S | 9,842 / 9,880 | 15,552 / 15,495 |
| MARSLANDER | M | 17,438 / 17,497 | 6,197 / 6,142 |
| BUGZAP | T | 17,029 / 17,105 | 6,260 / 6,182 |
| ISLAND | 2 | 13,062 / 13,095 | 6,156 / 6,146 |
| PLANETS | 2 | 9,750 / 9,749 | 11,895 / 11,909 |
| BYE | N | 4,384 / 4,412 | 21,983 / 21,955 |
| GREETER | Alex Enter | 16,233 / 16,387 | 8,524 / 8,387 |
| RIVERGAME | C | 16,229 / 16,333 | 8,040 / 7,929 |
| TURTLE | F 3 Enter | 18,191 / 18,288 | 2,098 / 2,004 |
| SOLVER | 8 | 22,791 / 22,882 | 1,459 / 1,380 |

Both guided routes also passed on this source set. In each language
the firmware visited 14 cassette and four book activities, checked the
corresponding responses, returned to the edited INTRO and answered a
direct BASIC calculation at the end. The [layout report](ELECTRON-CPC-LAYOUT.md)
covers the 38 action screens, 32 additional teaching screens and six
longer sessions. No physical CPC was used.

## Reproduce

From the checkout with Node 22 or later, use the bundled pin.
The [loader](../scripts/lib/electron-cpc-runtime.mjs) verifies the manifests,
JavaScript, WebAssembly and four required ROM files by SHA-256.
Leave `CPC_RUNTIME_ROOT` unset unless comparing the original #2647 checkout.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node scripts/electron-cpc-catalog.mjs --check
CPC_TAPE_DIR=/tmp/cpc-tapes CPC_TEACHING_DIR=/tmp/cpc-teaching node --test test/electron-cpc*.test.mjs
node scripts/probe-electron-cpc.mjs --screens /tmp/cpc-screens > cpc-results.jsonl
node scripts/probe-electron-cpc-sessions.mjs > cpc-sessions.jsonl
node scripts/package-electron-cpc.mjs --out CrispBASIC-CPC.html
./node_modules/.bin/playwright install chromium
node scripts/lib/electron-cpc-page.check.mjs CrispBASIC-CPC.html
```

Open `/tmp/cpc-screens/index.html` and `/tmp/cpc-teaching/index.html`
to compare English and German displays.
After the localized response the probe waits for another keyboard request
and two display scans before capturing the RGBA frame. CI retains the
images, indexes, JSON results, seven small tapes, 14 full tapes and the offline page in the `electron-cpc` artifact
for seven days.
After a GUI build, use
`node scripts/verify-electron-gallery.mjs http://127.0.0.1:8621/` with the
build served at that address. The browser test edits the third menu entry
to launch SKETCH twice, then visits PIANO, checks sound and mute and
returns to INTRO a third time in each UI language.

Use `--activity solver --language de` on the probe to repeat one edition.
The JSON lines include the response, screen digest, measured gap, peak
heap end, number of emulation slices and largest within-buffer audio span.
The HTML embeds the open firmware, program records, sources and credits.
