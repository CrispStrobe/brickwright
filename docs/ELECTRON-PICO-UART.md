# Electron Starter on a physical Pico with a browser terminal

The optional Web Serial terminal uses a computer as the display, keyboard
and speaker. The Pico runs the BASIC interpreter and evaluates drawing
and sound arguments. This route needs the existing PicoBB UART firmware,
a 3.3 V USB-to-UART adapter and a browser with Web Serial. The plain UART
console and the simulator are still available.

**Verification status**. The transport has been tested with Web Streams
and the pinned PicoBB firmware on an emulated RP2040. A physical Pico,
adapter, display latency and audible timing still need a bench test.

## Try PIANO

1. In **Code → BAS**, choose Raspberry Pi Pico with BBC BASIC or
   CrispBASIC. Use **Examples** to open **PIANO → EN**. Save any listing
   you want to keep on the board. The hardware action runs NEW and
   replaces the program in RAM.
2. If needed, use **Actions → Download Pico BASIC UF2** and copy the
   file to the RPI-RP2 drive in BOOTSEL mode. The console uses
   UART0 at 115200 baud. The adapter's TX connects to GP1, RX to GP0 and
   GND to GND. Power the Pico separately over USB. Close other serial
   monitors and disconnect any plain UART session.
3. From a secure browser context, open **Actions → Replace Pico listing
   and run with graphics and audio…**. Select the adapter. Reset the
   Pico when prompted, keeping the adapter connected. A counter tracks
   the upload. Long listings can take several seconds.
4. Click **Direct keys**, press **A** and check for C4, pitch 53. Try
   Up and Down, play **A S** and press **P** for playback. **Q** exits.
   **Stop** closes the terminal and attempts to interrupt the interpreter.
   If the board keeps running, reset it before using the console again.
5. For a tour, select **INTRO**, start the same action and press Space,
   3 and Return. Play a note and quit PIANO. Verify the visit mark. Each
   transition replaces the program in RAM on the same open port. No
   additional reset is needed during the tour. Click **Direct keys**
   again after an upload.

### What is sent

The [terminal adapter](../overlay/scratch-gui/src/lib/bw-basic/electron-pico.js)
edits a run copy. Keep the activity marker, entry lines and reserved
procedure as described in [the PicoBB guide](ELECTRON-PROFILES.md#play-the-picobb-editions).
Only run BASIC source you trust on the board. Physical BASIC can use
the board's own SYS and file operations.

The [serial session](../overlay/scratch-gui/src/lib/bw-basic/pico-uart.js)
waits for a matching banner and prompt, then checks NEW and each echoed
line. It sends at most 16 bytes per write and opens the keyboard after
the complete RUN echo. Arrow keys travel as VT100 sequences.
The [shared decoder](../overlay/scratch-gui/src/lib/bw-basic/pico-terminal.js)
retains raw bytes across reads, including split 24-byte records with signed
coordinates and amplitudes. It sends the same BBC VDU operations and
sound events as the simulator. The native text-only serial bridge does
not carry this binary protocol.

The terminal has no bridge to learner slots or project files. It never
stages a LittleFS image or asks for visitor data. INTRO carries menu
registers for the current tour. Stop, a source or route change, a broken
record or a disconnect drops unsent keys, discards incomplete bytes and
silences the player. Output is limited to 8 MiB per listing.

## Repeat the checks

Run from the repository root with the test dependencies installed.

```sh
node --test test/electron-pico-uart.test.mjs
PICOBB_UF2=/path/to/bbcbasic_console_pico_filesystem.uf2 \
  node --test test/electron-pico-uart.test.mjs
```

The first command checks split and malformed packets, prompt and
keyboard gating, menu transitions, file-service rejection and the
editor's response to cancellation. The second adds real interpreter
execution on rp2040js. The [firmware lock](../scripts/picobb/picobb.lock.json)
identifies the exact UF2 and SHA-256.

On the bench, record the board, adapter, firmware digest, operating system
and browser version. Check both profiles and languages. Record time to
first redraw, key response, sustained notes and replay spacing. Unplug
the adapter during a redraw and during a note, then stop partway through
an upload. Confirm silence, no further keys, no learner-slot change and
a clean new connection after reset. Repeat with a long TURTLE drawing.
