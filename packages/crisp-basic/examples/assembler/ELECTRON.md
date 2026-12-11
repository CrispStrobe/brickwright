# Acorn Electron in the Assembly Lab

Build the single-file editor with Node 24 and open the resulting
`.build/CrispBASIC-Assembly-Lab-Electron.html` in a browser.

```sh
npm ci
npm run package:assembler -- --electron
```

The file opens offline with the [Pixels](electron/pixels.bas) program
paused after `STA &3000`. The highlighted byte is FF. The eight white
squares in the magnifier correspond to bits 7 through 0 of that byte.
X and Y hold the column and row returned by OSBYTE 134. The stores at
&70 and &71 preserve that position for BASIC.

1. Select **Step into** twice. At &3001, the next scan line has only its
   outside pixels lit. The byte to the *right* of &3000 is at &3008.
2. Choose **Continue**. The CPU returns via RTS. BASIC reports cursor
   (5, 2) and byte 255. Replace `#&FF` with `#&AA`, then use **Trace pixels**
   to see alternating pixels and a result of 170.
3. Choose **Expand** to inspect the display. Click a pixel to find its
   address. The magnifier works in the other modes too.

The ordinary standalone build still starts at Multiply. Choose
**Acorn Electron** in its profile menu or append `#electron` to the URL.
In a matching Brickwright build, choose **Code → Scratch stage → BAS →
Acorn Electron · BBC BASIC + 6502 → Examples**. Choose a hardware lesson
or one of the English and German Starter programs.

## Play live, pause and change a note

Run `npm run package:assembler -- --live` after `npm ci`. Open
`.build/CrispBASIC-Electron-Live.html` in a browser. Choose **Play live**
and press A. The preloaded watch on &72 pauses PIANO at its first CPU
store. Choose **Step into** for CLC. Try **Step back** to reconstruct
the preceding state, or change `ADC #0` to `ADC #48` and choose
**Apply edit**. Clear the watch and choose **Resume live**. The note
that was waiting for USR now plays one octave higher. BASIC displays
148 for the pitch. Q ends the performance. **Save .bas** keeps your edits.

Run `npm run package:assembler -- --expanded` for the same lab with
[expanded PIANO](ELECTRON-EXPANDED.md) selected. A starts at 53 in this
edition, so the same change produces 101. The program menu contains
38 teaching and 38 expanded workshops. Each edition has its own drafts.
Expanded INTRO uses choice 18 for the welcome and 19 for BYE.

The [workshop guide](ELECTRON-WORKSHOPS.md) covers all 18 activities
and INTRO in English and German. Choose INTRO, select Play live, press
Space and enter a number followed by Return. Ending an activity returns
to the menu. BYE counts the 17 distinct activities visited on this page.
Each program starts with its own RAM. The 17 earlier activities and
INTRO use the [classic sources](electron-classic-source.mjs). BYE comes from an
adaptation of the expanded Starter collection. This verifies the mixed
lessons and their documented journeys. It does not establish parity
with every feature of the expanded tape or compatibility with a 32 KiB ROM.

- **Run** and **Trace 6502** use the sample Input field and deterministic
  instruction costs. **Play live** starts with an empty character queue.
  Click the video display to focus it. **Expand** also accepts keys.
  Both displays track physical switches independently of typed bytes.
  The on-screen switches stay latched until toggled or reset.
- **Pause** stops scheduling frames and silences audio. Use **Step into**,
  **Next BASIC** and **Step back** to inspect the current run. Only a
  literal immediate byte on a line containing a single assembled instruction
  can be patched. Every edited line must still match the code in RAM.
  A refused edit leaves memory and the call stack intact. Use **Discard edit**
  to restore the running source, or **Stop** to start again with wider changes.
- **History** groups direct stores and plotted pixels by 256-byte video
  page. Choose a page to inspect memory. Bulk clears and scroll copies
  are excluded. The timeline keeps the latest 128 ULA writes, status
  latches, IRQ entries and RTIs, stamped with device ticks.
- **Mute** silences audio without stopping the machine. The live player
  follows the ULA tone divider and a separate single BASIC sound channel.
  `SOUND 1` queues up to four notes and `SOUND 17` flushes before playing.
  Rests, duration, `ENVELOPE` and `SOUND OFF` are supported. Each event
  stream retains 256 records. Long playback gaps seek to the last two
  seconds. Indefinite envelopes hold after 60 seconds of automation.
  The two streams do not reproduce analogue mixing or exact oscillator phase.

### Drive a live worker

```js
import {createAssemblySession} from './src/assembler/session.mjs';

const session = await createAssemblySession('k$=GET$:PRINT k$', {
    machine: 'electron', live: true
});
try {
    const wait = await session.resume(); // reason === 'input'
    const done = await session.resume('continue', {input: 'A', keys: [-1, -66], elapsedCs: 2});
    console.log(wait.event.mode, done.variables['k$']);
} finally {
    session.stop();
}
```

Each live request supplies elapsed centiseconds, an optional replacement
list of held keys and new Latin-1 characters. An empty timed poll waits
for the declared delay. Negative INKEY checks the matrix immediately.
GET, GET$, INKEY$, INPUT, OSRDCH, OSBYTE 129 and OSWORD 0 keep the
suspended caller. OSWORD waits for the whole line before echoing.
WAIT advances without consuming input. The host can poll again on
`input` and `slice`. A slice yields after at most 2,000 BASIC or CPU
events and the next host request renews its instruction allowance.
A scripted run retains its absolute limits. The live text log rolls at
64 KiB. Pending input is capped at 64 KiB.

For an in-place edit, use `session.resume('patch', {source})`. Check
for `patch` or `rejected` and its message. A normal resume continues
that very machine. An explicit `session.resume('back')` replays from
the start, using the same recorded inputs, clock increments, key sets
and patches. Check `canBack` first. Back skips idle waits, cannot cross
the last accepted edit or END, and is disabled after 250,000 execution
events, 8,192 requests or 1,048,576 recorded input and source characters.
Forward execution continues without history. Stop and restart for a fresh
history. Reverse execution uses the source interpreter. For compiled
programs, the [live WASM worker](ELECTRON-COMPILED.md) supports keyboard
waits, CPU steps, watches and immediate edits through `onElectronStop`.
Omitting that callback keeps the finite-input route.

## Save and restore a live pause

Choose **Save state** while paused to download a JSON file. **Open**
shows its source. Choose **Restore state** to reconstruct the pause.
A normal Run or Play starts fresh. The file contains the source and
recorded keyboard input, including characters that BASIC never printed.
Use **Save .bas** when sharing only the listing.

The source worker accepts two commands for this. Call the first between
resumes with `canCheckpoint` true. Use the second as the first command in
a fresh live session with exactly the saved editor source.

```js
const {checkpoint} = await session.resume('checkpoint');
const next = await createAssemblySession(source, {machine: 'electron', live: true});
const restored = await next.resume('restore', {checkpoint});
if (restored.reason === 'restored') console.log(restored.lastStep?.after);
next.stop();
```

This is a replay checkpoint. It stores the original program, interpreter
limits, accepted changes, key matrix, queued characters and clock increments
with the event count of each slice. Replaying them re-creates the BASIC
continuation, CPU, arrays, RAM, display, palette, audio queue and history.
Replay is silent. Resume starts playback at the restored guest time.
The worker checks the journal and compares the resulting machine with a
saved fingerprint. Incompatible files fail in the new worker. The checksums
detect accidental changes and do not establish the origin of a file.

The same limits as Step back apply. An exhausted history leaves forward
execution and source export available. A saved checkpoint remains usable
after closing the original worker. The format is specific to the live
source interpreter and does not preserve a compiled WebAssembly stack.

## Six hardware experiments

| Listing | Write watch | What to inspect |
| --- | --- | --- |
| [Pixels](electron/pixels.bas) | &3000 | The first STA retires at cycle 26. The byte and the display change before RTS. |
| [Colour](electron/colour.bas) | &3A00 | Eight bands fill all 20 KiB in mode 2. Change the first &03 in the table to &30 to turn red into blue. |
| [String art](electron/strings.bas) | &5940 | BASIC draws 120 chords in mode 1. The CPU stamps a white diamond over them. Try a factor of 3. |
| [Keys](electron/keys.bas) | &0070 | Hold Shift and A. BASIC reads −1 twice. Release A at the watch. The two OSBYTE results are 255 and 0. |
| [Tone](electron/tone.bas) | &FE07 | Inspect the counter at &FE06 and preview the tone. Changing 70 to 141 halves the frequency. |
| [Interrupt](electron/irq.bas) | &0072 | Follow the PLA and RTI back to the interrupted loop. IRQ entry begins at 12,802 ticks. The final RTS completes at 12,844. |

## API and memory

```js
import {createAssemblySession} from './src/assembler/session.mjs';

const session = await createAssemblySession(source, {
    assembler: 'nmos6502', machine: 'electron', keys: [-1, -66]
});
try {
    const stop = await session.resume('continue', {watches: [0x3000]});
    console.log(stop.memory[0x3000], stop.electron.pixels.slice(0, 8));
    if (stop.reason !== 'end') await session.resume('continue', {keys: []});
} finally {
    session.stop();
}
```

- The first 32 KiB are RAM. DIM allocates &2000 through &2FFF in every
  mode. The maximum video aperture stays reserved when the mode changes.
  The portable guests keep their &2000 through &7FFF arena. Only the NMOS
  profile accepts the Electron machine option. A new session resets RAM,
  keys, clocks, interrupts and sound.
- Use `machine: 'electron'` with the source interpreter, assembly session,
  or `runCompiledWasm` and its worker. Compile the latter with
  `assembler: 'nmos6502'`. The host owns graphics queries on this route.
  The compiled result includes the final frame. The live source and
  compiled debuggers can inspect each instruction. The six hardware examples run on both
  `wasm32-wasi` and `wasm32-brickwright`.
- `electron.pixels` is an independent, top-left, row-major array of
  physical RGB indices. Red is bit 0, green bit 1 and blue bit 2.
  `POINT` reads the logical colour in BASIC coordinates with the origin
  at bottom left. The separate text panel records characters emitted
  through MOS. Raw stores affect the bitmap and OSBYTE 135 reads the
  bitmap for glyph recognition. Glyphs are independently drawn.
- MODE 0, 1 and 2 start at &3000, 3 at &4000, 4 and 5 at &5800 and
  6 at &6000. MODE 7 is unavailable. In modes 3 and 6 each group of eight
  scan lines has two additional blank lines. ULA writes can change the
  display mode without resetting the MOS text layout. Use MODE to change
  both together. Live MOS palette
  changes flash in complementary pairs every 25 fields. Scripted execution
  retains the first phase. A raw palette or control write ends MOS flashing.
- See the [portable service table](MOS.md). On Electron, OSBYTE 129
  with Y=&FF and a negative key code in X returns X=Y=255 for a held
  key and zeroes otherwise. OSBYTE 150 reads &FE00+X into Y, and 151
  writes Y there. The RAM inspector retains the last write in the ULA
  page. Reading a write-only register on the bus gives &FF.
- BASIC output, OSWRCH and VDU share a byte stream. Supported drawing
  operations include CLS, CLG, COLOUR, GCOL actions 0–4, MOVE, DRAW,
  ORIGIN, POINT, user glyphs, solid lines, dots, rectangles and circles.
  Some operations are CrispBASIC extensions. Windows, pixel-perfect
  firmware line algorithms and all VDU/PLOT commands are outside this set.

## Timing and limits

Scripted runs advance one nominal tick per retired CPU cycle. Empty timed
input advances it by 20,000 ticks per centisecond. The source interpreter's
TIME and MOS clocks share that counter. BASIC execution has no additional
charge. CPU cycles shown by the debugger exclude explicit input waits.
The ULA latches the periodic clock and display-end requests. A synthetic
IRQ vector uses &204/5. The handler must be in executable DIM memory,
acknowledge the event and preserve any registers it uses. Interrupt
entry counts toward the instruction limit.

Live execution adds RAM wait states and display fetch stalls to
the device clock. The CPU counter still shows raw instruction cycles.
See the [timing comparison](../../qualification/assembler-electron/README.md)
for all seven modes and the timer handler. The browser supplies elapsed
time in centiseconds, capped at ten per sample. This is a teaching
clock. There is no ROM boot, tape drive or guarantee of physical timing.
The sound inspector retains the short oscillator preview for scripted runs.

For the independent reference experiment, see the supplier's
`docs/ELECTRON.md` at the revision in
[the lock](../../src/assembler/bw-board.lock.json). No ROMs, recordings
of third-party application content or emulator code are shipped in the lab.

```sh
node --test tests/assembler-electron{,-live,-audio}.test.mjs
WASI_CC=/path/to/wasi-sdk/bin/clang npm run test:assembler:wasm
CRISP_BASIC_CHROMIUM=/path/to/chromium WASI_CC=/path/to/wasi-sdk/bin/clang npm run test:assembler:browser
```
