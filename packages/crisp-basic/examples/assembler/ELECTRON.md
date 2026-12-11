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
Acorn Electron · BBC BASIC + 6502** and select an example. The standalone
lab has seven additional workshops. Their editable listings can be
imported into Brickwright with the same machine selected.

## Six hardware experiments

| Listing | Write watch | What to inspect |
| --- | --- | --- |
| [Pixels](electron/pixels.bas) | &3000 | The first STA retires at cycle 26. The byte and the display change before RTS. |
| [Colour](electron/colour.bas) | &3A00 | Eight bands fill all 20 KiB in mode 2. Change the first &03 in the table to &30 to turn red into blue. |
| [String art](electron/strings.bas) | &5940 | BASIC draws 120 chords in mode 1. The CPU stamps a white diamond over them. Try a factor of 3. |
| [Keys](electron/keys.bas) | &0070 | Hold Shift and A. BASIC reads −1 twice. Release A at the watch. The two OSBYTE results are 255 and 0. |
| [Tone](electron/tone.bas) | &FE07 | Inspect the counter at &FE06 and preview the tone. Changing 70 to 141 halves the frequency. |
| [Interrupt](electron/irq.bas) | &0072 | Follow the PLA and RTI back to the interrupted loop. IRQ entry begins at 12,802 ticks. The final RTS completes at 12,844. |

## Seven mixed Starter activities

[The packaging helper](electron-starter.mjs) inserts a small routine into
each selected [CrispBASIC Starter](../electron-starter/) listing. The result
is editable, self-contained BASIC. The original files remain usable on
other machines. Each workshop supplies finite **Input**. Change it before
running. End with Q, followed by Return for TURTLE. The debugger samples
held switches separately at each resume. Choose **Trace 6502** to stop
on a write to &72.

| Activity | What BASIC and the CPU share |
| --- | --- |
| PATTERNS | After ten drawing batches, OSWRCH reassigns one logical colour without changing any line addresses. |
| SKETCH | The pen position selects an eight-row stamp in video RAM. |
| CLOCK | USR doubles the seconds value for a progress line under the clock face. |
| TURTLE | A square drawn by four commands ends at a stamp. The line count goes to zero page. |
| GREETER | The subroutine follows a CALL descriptor and converts the first ASCII lowercase letter of a name to uppercase. |
| SOLVER | Move the start point and see the column reflected in the bottom margin. |
| PLANETS | A short indexed loop adds a row of stars after the orbital drawing. |

Only these workflows with the supplied inputs are qualified. Games,
the tape launcher, persistent learner state and other Starter paths need
separate checks. The input field is a scripted stream, so long-running
polling loops with no exit key can reach the statement or output limit.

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
  The compiled result includes the final frame. The source debugger can
  inspect every instruction. The six hardware examples run on both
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
  both together. Only the first phase of flashing colours is rendered.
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

The board advances one nominal tick per retired CPU cycle. Empty timed
input advances it by 20,000 ticks per centisecond. The source interpreter's
TIME and MOS clocks share that counter. BASIC execution has no additional
charge. CPU cycles shown by the debugger exclude explicit input waits.
The ULA latches the periodic clock and display-end requests. A synthetic
IRQ vector uses &204/5. The handler must be in executable DIM memory,
acknowledge the event and preserve any registers it uses. Interrupt
entry counts toward the instruction limit.

The sound inspector records counter writes and mode changes. Preview
plays a short square wave after a user gesture. The frequency for the
tested counter values is 31,250 divided by the counter plus one. There
is no BBC BASIC SOUND queue, ROM boot, bus contention, cassette subsystem,
real-time key polling, raster history or physical timing guarantee.

For the independent reference experiment, see the supplier's
`docs/ELECTRON.md` at the revision in
[the lock](../../src/assembler/bw-board.lock.json). No ROMs, recordings
of third-party application content or emulator code are shipped in the lab.

```sh
node --test tests/assembler-electron.test.mjs
WASI_CC=/path/to/wasi-sdk/bin/clang npm run test:assembler:wasm
CRISP_BASIC_CHROMIUM=/path/to/chromium WASI_CC=/path/to/wasi-sdk/bin/clang npm run test:assembler:browser
```
